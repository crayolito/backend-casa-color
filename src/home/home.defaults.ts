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
      imageUrl: '/img/img-auxiliar2.jpg',
      title: 'Línea Art',
      textPosition: 'top',
      scheme: 'dark',
    },
    {
      id: 'slide-deco-1',
      imageUrl: '/img/img-auxiliar2.jpg',
      title: 'Línea Deco',
      buttonText: 'Ver gama',
      textPosition: 'top',
      scheme: 'dark',
    },
    {
      id: 'slide-tecno-1',
      imageUrl: '/img/img-auxiliar2.jpg',
      title: 'Línea Tecno',
      buttonText: 'Ver gama',
      textPosition: 'top',
      scheme: 'dark',
    },
  ],
};

export const DEFAULT_HOME_FIND_PRODUCT: HomeFindProductDto = {
  title: 'Encuentra un producto',
  sectionBgColor: '#dd3333',
  sectionTextColor: '#ffffff',
};

export const DEFAULT_HOME_CATEGORIES: HomeCategoriesDto = {
  title: '',
  items: [],
};

export const DEFAULT_HOME_FOOTER: HomeFooterDto = {
  topImageUrl: '/img/decor/red-paint.png',
  logoUrl: '/img/casa-color-logo.jpg',
  widgetsBgColor: '#dd3333',
  widgetsTextColor: '#ffffff',
  columns: [
    {
      type: 'text',
      lines: [
        'Av. 6 de Agosto esq. Belisario Salinas',
        'Sopocachi, La Paz',
        'Bolivia',
      ],
    },
    {
      type: 'text',
      lines: [
        'Consultas y pedidos',
        '+591 2 2421800',
        '+591 3 3432200',
        '+591 4 4451100',
      ],
    },
    {
      type: 'links',
      links: [
        { label: 'Empresa', href: '/empresa' },
        { label: 'Catálogos', href: '/catalogos' },
        { label: 'Aviso Legal', href: '/aviso-legal' },
        { label: 'Política de Datos', href: '/politica-de-datos' },
        { label: 'Contacto', href: '/contacto' },
      ],
    },
  ],
  address: [
    'Av. 6 de Agosto esq. Belisario Salinas',
    'Sopocachi, La Paz',
    'Bolivia',
  ],
  phones: ['+591 2 2421800', '+591 3 3432200', '+591 4 4451100'],
  /** @deprecated Preferí `columns` con type links. */
  legalLinks: [
    { label: 'Empresa', href: '/empresa' },
    { label: 'Catálogos', href: '/catalogos' },
    { label: 'Aviso Legal', href: '/aviso-legal' },
    { label: 'Política de Datos', href: '/politica-de-datos' },
    { label: 'Contacto', href: '/contacto' },
  ],
  social: {
    instagram: { url: 'https://www.instagram.com/casacolor.bo', show: true },
    tiktok: { url: '', show: false },
    facebook: { url: 'https://www.facebook.com/casacolor.bo', show: true },
  },
  copyright: {
    text: '© 2026 Casa Color Bolivia',
    designBy: 'Crayolito',
    designByHref: '',
  },
};

export const DEFAULT_HOME_FLOATING: HomeFloatingDto = {
  whatsapp: {
    enabled: true,
    phone: '59122421800',
    message: 'Hola Casa Color, quiero información sobre productos',
  },
};

export const DEFAULT_HOME_NAV: HomeNavDto = {
  items: [
    {
      id: 'nav-productos',
      label: 'PRODUCTOS',
      children: [
        {
          id: 'nav-prod-interiores',
          label: 'PINTURAS INTERIORES',
          destination: {
            type: 'category',
            slug: 'pinturas-interiores',
            name: 'Pinturas Interiores',
          },
        },
        {
          id: 'nav-prod-exteriores',
          label: 'PINTURAS EXTERIORES',
          destination: {
            type: 'category',
            slug: 'pinturas-exteriores',
            name: 'Pinturas Exteriores',
          },
        },
        {
          id: 'nav-prod-esmaltes',
          label: 'ESMALTES',
          destination: {
            type: 'category',
            slug: 'esmaltes',
            name: 'Esmaltes',
          },
        },
        {
          id: 'nav-prod-maderas',
          label: 'MADERAS',
          destination: {
            type: 'category',
            slug: 'maderas',
            name: 'Maderas',
          },
        },
      ],
    },
    {
      id: 'nav-catalogos',
      label: 'CATÁLOGOS',
      destination: { type: 'page', slug: 'catalogos', name: 'Catálogos' },
      children: [],
    },
    {
      id: 'nav-docs',
      label: 'DOCUMENTACIÓN',
      children: [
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
