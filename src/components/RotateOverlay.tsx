import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/useI18n';

export function RotateOverlay() {
  const { t } = useI18n();
  const [portrait, setPortrait] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait)');
    const update = (): void => setPortrait(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  if (!portrait || dismissed) return null;
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-[#1C1917]/95 p-6 text-center">
      <div className="text-5xl" aria-hidden>
        &#x21BB;
      </div>
      <p className="text-lg font-semibold text-[#F5F5F4]">{t('rotate.title')}</p>
      <p className="text-sm text-[#A8A29E]">{t('rotate.subtitle')}</p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="min-h-[44px] min-w-[44px] rounded-lg border border-[#D97706] px-4 py-2 text-[#D97706]"
      >
        {t('rotate.dismiss')}
      </button>
    </div>
  );
}
