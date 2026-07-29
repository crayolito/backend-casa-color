export interface ContactoSettings {
  heroImageUrl: string;
  centralAddressLines: string[];
  centralPhone: string;
  centralWhatsapp: string;
  centralEmail: string;
  attentionLabel: string;
  infoRequestLabel: string;
}

export const CONTACTO_SETTING_KEY = 'contacto';

export const DEFAULT_CONTACTO_SETTINGS: ContactoSettings = {
  heroImageUrl: '',
  centralAddressLines: [
    'Av. Cristo Redentor 2850',
    'Equipetrol Norte',
    'Santa Cruz de la Sierra',
    'BOLIVIA',
  ],
  centralPhone: '+591 3 344-1200',
  centralWhatsapp: '59133441200',
  centralEmail: 'info@pinturas-colom.bo',
  attentionLabel: 'Atención al Cliente',
  infoRequestLabel: 'Solicitud de Información',
};
