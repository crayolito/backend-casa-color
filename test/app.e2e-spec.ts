import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

describe('Casa Color API (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let accessToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();

    dataSource = app.get(DataSource);

    // Limpiamos el catálogo completo para que el test sea idempotente
    // (re-correrlo no choca con slugs ya insertados).
    await dataSource.query(`DELETE FROM site_settings`);
    await dataSource.query(`DELETE FROM products`);
    await dataSource.query(`DELETE FROM catalogs`);
    await dataSource.query(`DELETE FROM categories`);

    const hash = await bcrypt.hash('AdminCasaColor12', 12);
    await dataSource.query(`DELETE FROM admin_user`);
    await dataSource.query(
      `INSERT INTO admin_user (email, password_hash) VALUES ($1, $2)`,
      ['admin@casacolor.local', hash],
    );
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /auth/login happy path', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'admin@casacolor.local',
        password: 'AdminCasaColor12',
      })
      .expect(201);

    expect(res.body.data.accessToken).toBeDefined();
    accessToken = res.body.data.accessToken as string;
  });

  it('POST /auth/login wrong password → 401', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'admin@casacolor.local',
        password: 'wrong-password-xx',
      })
      .expect(401);
  });

  it('POST /admin/categories without token → 401', async () => {
    await request(app.getHttpServer())
      .post('/admin/categories')
      .send({ name: 'Pinturas' })
      .expect(401);
  });

  it('mass assignment: forbidden fields rejected', async () => {
    await request(app.getHttpServer())
      .post('/admin/categories')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Pinturas', passwordHash: 'hack', role: 'superadmin' })
      .expect(400);
  });

  it('full flow: category → catalog → product → public read', async () => {
    const cat = await request(app.getHttpServer())
      .post('/admin/categories')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Pinturas E2E' })
      .expect(201);

    const categoryId = cat.body.data.id as number;

    const catalog = await request(app.getHttpServer())
      .post('/admin/catalogs')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ categoryId, name: 'Latex E2E' })
      .expect(201);

    const catalogId = catalog.body.data.id as number;

    const product = await request(app.getHttpServer())
      .post('/admin/products')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        catalogId,
        title: 'Latex Premium E2E',
        presentations: [{ value: '1 Litro' }],
        finishes: [{ name: 'Mate' }],
        colors: [{ name: 'Blanco', hexCode: '#FFFFFF' }],
        sections: [
          {
            title: 'Usos',
            icon: 'brush',
            content: [{ type: 'paragraph', text: 'Interior' }],
          },
        ],
      })
      .expect(201);

    expect(product.body.data.presentations).toHaveLength(1);
    expect(product.body.data.finishes).toHaveLength(1);
    expect(product.body.data.colors).toHaveLength(1);
    expect(product.body.data.sections).toHaveLength(1);

    const slug = product.body.data.slug as string;
    const publicProduct = await request(app.getHttpServer())
      .get(`/public/products/${slug}`)
      .expect(200);

    expect(publicProduct.body.data.title).toBe('Latex Premium E2E');
    expect(publicProduct.body.data.presentations[0].value).toBe('1 Litro');

    const publicCats = await request(app.getHttpServer())
      .get('/public/categories')
      .expect(200);
    expect(publicCats.body.data.length).toBeGreaterThan(0);
    expect(publicCats.body.meta).toBeDefined();
  });

  it('site settings upsert + public get', async () => {
    await request(app.getHttpServer())
      .put('/admin/site-settings/contacto')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ value: { email: 'info@casacolor.local', telefono: '700' } })
      .expect(200);

    const res = await request(app.getHttpServer())
      .get('/public/site-settings/contacto')
      .expect(200);
    expect(res.body.data.value.email).toBe('info@casacolor.local');
  });

  it('GET /public/empresa returns defaults when unset', async () => {
    const res = await request(app.getHttpServer())
      .get('/public/empresa')
      .expect(200);
    expect(res.body.data.hero).toBeDefined();
    expect(res.body.data.sections.length).toBeGreaterThanOrEqual(1);
  });

  it('PUT /admin/empresa without token → 401', async () => {
    await request(app.getHttpServer())
      .put('/admin/empresa')
      .send({
        hero: { imageUrl: '' },
        sections: [
          {
            id: 'sec-1',
            title: 'Historia',
            descriptionHtml: '<p>x</p>',
            sortOrder: 0,
          },
        ],
      })
      .expect(401);
  });

  it('PUT /admin/empresa happy path + rejects invalid titleColor', async () => {
    await request(app.getHttpServer())
      .put('/admin/empresa')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        hero: {
          imageUrl: 'https://cdn.example/hero.jpg',
        },
        sections: [
          {
            id: 'sec-e2e',
            title: 'Historia E2E',
            titleColor: '#dd3333',
            descriptionHtml: '<p>Historia</p>',
            sideImageUrl: 'https://cdn.example/side.jpg',
            sortOrder: 0,
          },
        ],
      })
      .expect(200);

    const publicRes = await request(app.getHttpServer())
      .get('/public/empresa')
      .expect(200);
    expect(publicRes.body.data.hero.imageUrl).toBe(
      'https://cdn.example/hero.jpg',
    );
    expect(publicRes.body.data.hero.heading).toBeUndefined();
    expect(publicRes.body.data.sections[0].title).toBe('Historia E2E');

    await request(app.getHttpServer())
      .put('/admin/empresa')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        hero: { imageUrl: '' },
        sections: [
          {
            id: 'sec-bad',
            title: 'Bad color',
            titleColor: 'not-a-hex',
            descriptionHtml: '<p>x</p>',
            sortOrder: 0,
          },
        ],
      })
      .expect(400);
  });
});
