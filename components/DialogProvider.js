// components/DialogProvider.js
// Uygulama genelinde tek tip uyarı penceresi. Ekranlar useDialog() ile alert(başlık, mesaj, butonlar) çağırır;
// pencere ThemedDialog ile temaya uygun çizilir.
import { createContext, useCallback, useContext, useState } from 'react';
import ThemedDialog from './ThemedDialog';

/**
 * @typedef {Object} DialogButton
 * @property {string} text
 * @property {'default' | 'cancel' | 'destructive'} [style]
 * @property {() => void} [onPress]
 * @property {string} [icon]
 */
/**
 * @typedef {Object} DialogOptions
 * @property {string} [icon] MaterialCommunityIcons adı
 * @property {string} [eyebrow] başlığın üstündeki kısa etiket
 */
/** @typedef {(title: string, message?: string, buttons?: DialogButton[], options?: DialogOptions) => void} ShowDialog */

/** @type {import('react').Context<ShowDialog | null>} */
const DialogContext = createContext(null);

// Buton türüne göre ThemedDialog görünümü.
const VARIANT = { destructive: 'danger', cancel: 'secondary', default: 'primary' };

/** @param {{ children: import('react').ReactNode }} props */
export function DialogProvider({ children }) {
  // Pencere kapanırken (solarken) son içerik ekranda kalır.
  const [dialog, setDialog] = useState(/** @type {null | { title: string, message?: string, buttons: DialogButton[], options: DialogOptions }} */ (null));
  const [visible, setVisible] = useState(false);
  const show = useCallback((title, message, buttons, options) => {
    setDialog({ title, message, buttons: buttons?.length ? buttons : [{ text: 'Tamam' }], options: options || {} });
    setVisible(true);
  }, []);
  const close = useCallback(() => setVisible(false), []);
  const buttons = dialog?.buttons || [];
  const cancel = buttons.find(button => button.style === 'cancel');
  const destructive = buttons.some(button => button.style === 'destructive');
  // Önce işlem butonları, iptal en sonda; diğer pencerelerle aynı düzen.
  const ordered = [...buttons.filter(button => button.style !== 'cancel'), ...(cancel ? [cancel] : [])];
  const actions = ordered.map(button => ({
    label: button.text,
    icon: button.icon,
    variant: VARIANT[button.style || 'default'],
    onPress: () => { close(); button.onPress?.(); },
  }));
  return (
    <DialogContext.Provider value={show}>
      {children}
      {dialog && <ThemedDialog
        visible={visible}
        onClose={() => { close(); cancel?.onPress?.(); }}
        icon={dialog.options.icon || (destructive ? 'alert-outline' : 'information-outline')}
        eyebrow={dialog.options.eyebrow}
        title={dialog.title}
        message={dialog.message}
        actions={actions}
      />}
    </DialogContext.Provider>
  );
}

/** @returns {ShowDialog} */
export function useDialog() {
  const show = useContext(DialogContext);
  if (!show) throw new Error('DialogProvider gerekli.');
  return show;
}
