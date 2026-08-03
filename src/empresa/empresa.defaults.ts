export interface EmpresaHero {
  imageUrl: string;
}

export interface EmpresaSection {
  id: string;
  title: string;
  titleColor?: string;
  descriptionHtml: string;
  /** @deprecated No se usa en UI ni se persiste en saves nuevos. */
  largeImageUrl?: string;
  sideImageUrl?: string;
  sortOrder: number;
}

export interface EmpresaContent {
  hero: EmpresaHero;
  sections: EmpresaSection[];
}

export const EMPRESA_SETTING_KEY = 'empresa';

export const DEFAULT_EMPRESA_TITLE_COLOR = '#dd3333';

export const DEFAULT_EMPRESA_CONTENT: EmpresaContent = {
  hero: {
    imageUrl: '',
  },
  sections: [
    {
      id: 'sec-calidad',
      title: 'Calidad y tecnología',
      titleColor: DEFAULT_EMPRESA_TITLE_COLOR,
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
      titleColor: DEFAULT_EMPRESA_TITLE_COLOR,
      descriptionHtml: `
<p><strong>Casa Color</strong> es una empresa dedicada a la comercialización de pinturas, adhesivos y soluciones para la construcción. Trabajamos con marcas de referencia para acompañar a profesionales y hogares.</p>
<p>La empresa siempre ha seguido su trayectoria dentro del mundo de las pinturas como una empresa familiar, con una amplia gama de productos fruto de una constante investigación y de modernos sistemas de producción.</p>
`.trim(),
      sideImageUrl: '',
      sortOrder: 1,
    },
  ],
};
