import { HomeBannerDto } from './dto/home-banner.dto';
import { HomeCategoriesDto } from './dto/home-categories.dto';
import { HomeFindProductDto } from './dto/home-find-product.dto';
import { HomeFloatingDto } from './dto/home-floating.dto';
import { HomeFooterDto } from './dto/home-footer.dto';
import { HomeHeaderDto } from './dto/home-header.dto';
import { HomeNavDto } from './dto/home-nav.dto';

export const HOME_SETTING_KEYS = [
  'home.header',
  'home.banner',
  'home.find-product',
  'home.categories',
  'home.footer',
  'home.floating',
  'home.nav',
] as const;

export type HomeSection =
  | 'header'
  | 'banner'
  | 'find-product'
  | 'categories'
  | 'footer'
  | 'floating'
  | 'nav';

export const HOME_SECTIONS: HomeSection[] = [
  'header',
  'banner',
  'find-product',
  'categories',
  'footer',
  'floating',
  'nav',
];

export function sectionToKey(section: HomeSection): string {
  return `home.${section}`;
}

export const DEFAULT_HOME_HEADER: HomeHeaderDto = {
  imageUrl: '/img/casa-color-logo.jpg',
  altText: 'Casa Color',
  link: '/',
};

export const DEFAULT_HOME_BANNER: HomeBannerDto = {
  autoplay: true,
  intervalMs: 4000,
  slides: [
    {
      id: 'slide-art-1',
      imageUrl: '/img/slides/slide-linea-art-9.jpg',
      title: 'Línea Art',
      textPosition: 'top',
      scheme: 'dark',
    },
    {
      id: 'slide-deco-1',
      imageUrl: '/img/slides/slide-linea-deco-4.jpg',
      title: 'Línea Deco',
      buttonText: 'Ver gama',
      textPosition: 'top',
      scheme: 'dark',
    },
    {
      id: 'slide-tecno-1',
      imageUrl: '/img/slides/slide-linea-tecno-1.jpg',
      title: 'Línea Tecno',
      buttonText: 'Ver gama',
      textPosition: 'top',
      scheme: 'dark',
    },
    {
      id: 'slide-art-2',
      imageUrl: '/img/slides/slide-linea-art-8.jpg',
      title: 'Línea Art',
      textPosition: 'bottom',
      scheme: 'dark',
    },
    {
      id: 'slide-deco-2',
      imageUrl: '/img/slides/linea-deco-imagen-destacada.jpg',
      title: 'Línea Deco',
      buttonText: 'Ver gama',
      textPosition: 'top',
      scheme: 'dark',
    },
    {
      id: 'slide-tecno-2',
      imageUrl: '/img/slides/slide-linea-tecno-2.jpg',
      title: 'Línea Tecno',
      buttonText: 'Ver gama',
      textPosition: 'middle',
      scheme: 'light',
    },
    {
      id: 'slide-art-3',
      imageUrl: '/img/slides/slide-linea-art-7.jpg',
      title: 'Línea Art',
      textPosition: 'bottom',
      scheme: 'light',
    },
    {
      id: 'slide-deco-3',
      imageUrl: '/img/slides/slide-linea-deco-5.jpg',
      title: 'Línea Deco',
      buttonText: 'Ver gama',
      textPosition: 'bottom',
      scheme: 'dark',
    },
    {
      id: 'slide-tecno-3',
      imageUrl: '/img/slides/slide-linea-tecno-4.jpg',
      title: 'Línea Tecno',
      buttonText: 'Ver gama',
      textPosition: 'middle',
      scheme: 'dark',
    },
  ],
};

export const DEFAULT_HOME_FIND_PRODUCT: HomeFindProductDto = {
  title: 'Encuentra un producto',
};

export const DEFAULT_HOME_CATEGORIES: HomeCategoriesDto = {
  title: '',
  items: [],
};

export const DEFAULT_HOME_FOOTER: HomeFooterDto = {
  topImageUrl: '/img/decor/red-paint.png',
  logoUrl: '/img/casa-color-logo.jpg',
  address: [
    'Polígono Industrial Sur 8',
    'Avenida Sonella 127',
    '12200 ONDA',
    'Castellón · Spain',
  ],
  phones: ['964 431 110', '964 444 145', '964 521 387'],
  legalLinks: [
    { label: 'Empresa', href: '/empresa' },
    { label: 'Aviso Legal', href: '#' },
    { label: 'Política Protección de Datos', href: '#' },
    { label: 'Contacto', href: '/contacto' },
  ],
  social: {
    instagram: { url: '', show: false },
    tiktok: { url: '', show: false },
    facebook: { url: '', show: false },
  },
  copyright: {
    text: '© 2026 José Alejandro Sahonero Salas',
    designBy: 'Crayolito',
    designByHref: '',
  },
};

export const DEFAULT_HOME_FLOATING: HomeFloatingDto = {
  whatsapp: {
    enabled: false,
    phone: '',
    message: 'Hola, quiero información',
  },
};

export const DEFAULT_HOME_NAV: HomeNavDto = {
  items: [
    {
      id: 'nav-decoracion',
      label: 'DECORACIÓN',
      destination: { type: 'page', slug: 'catalogos', name: 'Catálogos' },
      children: [
        {
          id: 'nav-decoracion-deco',
          label: 'LÍNEA DECO',
          destination: { type: 'page', slug: 'catalogos', name: 'Catálogos' },
        },
      ],
    },
    {
      id: 'nav-industria',
      label: 'INDUSTRIA',
      destination: { type: 'page', slug: 'catalogos', name: 'Catálogos' },
      children: [
        {
          id: 'nav-industria-tecno',
          label: 'LÍNEA TECNO',
          destination: { type: 'page', slug: 'catalogos', name: 'Catálogos' },
        },
      ],
    },
    {
      id: 'nav-arte',
      label: 'ARTE',
      children: [
        {
          id: 'nav-arte-dev',
          label: 'EN DESARROLLO',
        },
      ],
    },
    {
      id: 'nav-docs',
      label: 'DOCUMENTACIÓN',
      children: [
        {
          id: 'nav-docs-catalogos',
          label: 'CATÁLOGOS',
          destination: { type: 'page', slug: 'catalogos', name: 'Catálogos' },
        },
        {
          id: 'nav-docs-cartas',
          label: 'CARTAS DE COLOR',
          destination: {
            type: 'page',
            slug: 'cartas-de-color',
            name: 'Cartas de color',
          },
        },
        {
          id: 'nav-docs-fichas',
          label: 'FICHAS TÉCNICAS',
          destination: {
            type: 'page',
            slug: 'fichas-tecnicas',
            name: 'Fichas técnicas',
          },
        },
      ],
    },
    {
      id: 'nav-empresa',
      label: 'EMPRESA',
      destination: { type: 'page', slug: 'empresa', name: 'Empresa' },
      children: [],
    },
    {
      id: 'nav-contacto',
      label: 'CONTACTO',
      destination: { type: 'page', slug: 'contacto', name: 'Contacto' },
      children: [],
    },
  ],
};
