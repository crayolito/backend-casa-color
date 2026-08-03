/**
 * Seed de páginas de documentación / configuración (site_settings).
 * Idempotente: UPSERT por key.
 *
 * Keys: aviso-legal, politica-datos, empresa, contacto
 *
 * Uso: npm run seed:contenido
 */
import 'dotenv/config';
import dataSource from '../src/database/data-source';
import { DEFAULT_EMPRESA_CONTENT } from '../src/empresa/empresa.defaults';
import { DEFAULT_CONTACTO_SETTINGS } from '../src/contacto/contacto.defaults';

const AVISO_LEGAL = {
  title: 'Aviso Legal',
  bodyHtml: `
<p><strong>Casa Color Bolivia</strong> (en adelante, «la Empresa») pone a disposición de los usuarios el presente sitio web con carácter informativo sobre productos de pintura, adhesivos y soluciones para la construcción.</p>
<h2>1. Datos identificativos</h2>
<ul>
  <li>Razón social: Casa Color Bolivia</li>
  <li>Domicilio: Av. 6 de Agosto esq. Belisario Salinas, Sopocachi, La Paz, Bolivia</li>
  <li>Teléfono: +591 2 2421800</li>
  <li>Correo: info@casacolor.com.bo</li>
</ul>
<h2>2. Objeto del sitio</h2>
<p>El sitio tiene por objeto presentar catálogos, fichas técnicas, cartas de color y datos de contacto. No constituye una plataforma de comercio electrónico ni de contratación a distancia.</p>
<h2>3. Condiciones de uso</h2>
<p>El usuario se compromete a utilizar el sitio de forma lícita y respetuosa. Queda prohibido alterar, reproducir o distribuir contenidos sin autorización escrita de la Empresa, salvo uso personal e informativo.</p>
<h2>4. Propiedad intelectual</h2>
<p>Los textos, imágenes, logotipos, catálogos y marcas (Sur, Trebol, Bell's, Coral Bolivia, Sikkens y demás) son propiedad de sus respectivos titulares. Su uso en este sitio no implica cesión de derechos.</p>
<h2>5. Limitación de responsabilidad</h2>
<p>La información técnica publicada es orientativa. El usuario debe verificar ficha técnica y condiciones de aplicación antes de cualquier uso profesional. La Empresa no responde por daños derivados del uso indebido de la información del sitio.</p>
<h2>6. Legislación aplicable</h2>
<p>Este aviso se rige por las leyes del Estado Plurinacional de Bolivia. Cualquier controversia se someterá a los tribunales competentes de La Paz.</p>
`.trim(),
};

const POLITICA_DATOS = {
  title: 'Política de Protección de Datos',
  bodyHtml: `
<p>Casa Color Bolivia respeta la privacidad de las personas que visitan este sitio y de quienes nos contactan por teléfono, WhatsApp o correo electrónico.</p>
<h2>1. Responsable del tratamiento</h2>
<p>Casa Color Bolivia · Av. 6 de Agosto esq. Belisario Salinas, Sopocachi, La Paz · info@casacolor.com.bo · +591 2 2421800</p>
<h2>2. Datos que tratamos</h2>
<ul>
  <li>Datos de contacto que usted nos facilite (nombre, teléfono, correo, mensaje).</li>
  <li>Datos técnicos de navegación (dirección IP, tipo de dispositivo) necesarios para el funcionamiento del sitio y la seguridad.</li>
</ul>
<h2>3. Finalidad</h2>
<p>Atender consultas comerciales, brindar información de productos y sucursales, y mejorar la experiencia del sitio. No vendemos datos personales a terceros.</p>
<h2>4. Base y conservación</h2>
<p>Tratamos los datos con su consentimiento o para responder una solicitud legítima. Conservamos la información el tiempo necesario para la finalidad indicada y las obligaciones legales aplicables en Bolivia.</p>
<h2>5. Derechos</h2>
<p>Puede solicitar acceso, rectificación o eliminación de sus datos escribiendo a <strong>info@casacolor.com.bo</strong>. Responderemos en plazos razonables conforme a la normativa vigente.</p>
<h2>6. Seguridad</h2>
<p>Aplicamos medidas técnicas y organizativas para proteger la información. Ningún sistema es 100 % seguro; si detecta un incidente, le pedimos que nos lo comunique.</p>
<h2>7. Actualizaciones</h2>
<p>Podemos actualizar esta política. La versión vigente se publica en esta página con la fecha de la última revisión.</p>
<p><em>Última actualización: julio 2026.</em></p>
`.trim(),
};

const EMPRESA_CONTENT = {
  ...DEFAULT_EMPRESA_CONTENT,
  hero: {
    imageUrl: '',
  },
  sections: [
    {
      id: 'sec-calidad',
      title: 'Calidad y tecnología',
      titleColor: '#dd3333',
      descriptionHtml: `
<p>En todos los procesos de producción, envasado, etc., <strong>Casa Color</strong> cuenta con maquinaria de última tecnología que nos permite alcanzar unos altos estándares de calidad, a la vez que rapidez y flexibilidad.</p>
<p>Todos los procesos están controlados, desde que entra una materia prima, hasta que el producto acabado llega a nuestros clientes. Nuestro laboratorio de <strong>calidad y de I+D</strong> posee los más modernos elementos de análisis y control.</p>
`.trim(),
      sideImageUrl: '',
      sortOrder: 0,
    },
    {
      id: 'sec-historia',
      title: 'Historia',
      titleColor: '#dd3333',
      descriptionHtml: `
<p><strong>Casa Color</strong> es una empresa boliviana dedicada a la comercialización de pinturas, adhesivos y soluciones para la construcción. Trabajamos con marcas de referencia en el mercado — <strong>Sur</strong>, <strong>Trebol</strong>, <strong>Bell's</strong>, <strong>Coral Bolivia</strong> y <strong>Sikkens</strong> — para acompañar a profesionales y hogares en todo el país.</p>
<p>Desde La Paz, Santa Cruz y Cochabamba, acercamos catálogos, cartas de color y asesoramiento técnico a quien construye, reforma o decora.</p>
`.trim(),
      sideImageUrl: '',
      sortOrder: 1,
    },
  ],
};

const CONTACTO_SETTINGS = {
  ...DEFAULT_CONTACTO_SETTINGS,
  heroImageUrl: '',
  centralAddressLines: [
    'Av. 6 de Agosto esq. Belisario Salinas',
    'Sopocachi, La Paz',
    'Bolivia',
  ],
  centralPhone: '+591 2 2421800',
  centralWhatsapp: '59122421800',
  centralEmail: 'info@casacolor.com.bo',
  attentionLabel: 'Atención al Cliente',
  infoRequestLabel: 'Solicitud de Información',
};

const CONTENTS: Array<{ key: string; value: object }> = [
  { key: 'aviso-legal', value: AVISO_LEGAL },
  { key: 'politica-datos', value: POLITICA_DATOS },
  { key: 'empresa', value: EMPRESA_CONTENT },
  { key: 'contacto', value: CONTACTO_SETTINGS },
];

async function upsertSetting(key: string, value: object): Promise<void> {
  await dataSource.query(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ($1, $2::jsonb, now())
     ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value, updated_at = now()`,
    [key, JSON.stringify(value)],
  );
}

async function seedContenido(): Promise<void> {
  await dataSource.initialize();

  try {
    for (const { key, value } of CONTENTS) {
      await upsertSetting(key, value);
      console.log(`Upserted: ${key}`);
    }
    console.log('Contenido seed done.');
  } finally {
    await dataSource.destroy();
  }
}

seedContenido().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
