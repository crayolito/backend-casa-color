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
