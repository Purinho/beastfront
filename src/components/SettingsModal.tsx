import { useState } from 'react';
import type { BattleMode } from '@/engine/types';
import { SUPPORTED_LOCALES } from '@/i18n';
import { useI18n } from '@/i18n/useI18n';
import type { PlaybackSpeed } from '@/store/useBattleStore';
import { usePlayerStore } from '@/store/usePlayerStore';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: Props) {
  const { locale, setLocale, t } = useI18n();
  const save = usePlayerStore((s) => s.save);
  const updateSettings = usePlayerStore((s) => s.updateSettings);
  const endTutorial = usePlayerStore((s) => s.endTutorial);
  const exportSaveJson = usePlayerStore((s) => s.exportSaveJson);
  const importSaveJson = usePlayerStore((s) => s.importSaveJson);
  const resetSave = usePlayerStore((s) => s.resetSave);

  const [backupText, setBackupText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const chip = (active: boolean): string =>
    'min-h-[44px] rounded-md border px-3 text-xs ' +
    (active
      ? 'border-[#D97706] bg-[#D97706] font-bold text-[#1C1917]'
      : 'border-[#57534E] bg-[#1C1917] text-[#F5F5F4]');

  const handleExport = (): void => {
    const json = exportSaveJson();
    setBackupText(json);
    navigator.clipboard?.writeText(json).catch(() => {});
    setStatusMsg(t('settings.exportedMsg'));
  };

  const handleImport = (): void => {
    const res = importSaveJson(backupText);
    if (res.ok) {
      setStatusMsg(t('settings.importedMsg'));
    } else {
      setStatusMsg(res.error);
    }
  };

  const handleReset = (): void => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetSave();
    setConfirmReset(false);
    setBackupText('');
    setStatusMsg(t('settings.resetMsg'));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-xl border border-[#44403C] bg-[#292524] p-4 text-sm text-[#F5F5F4]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#D97706]">{t('settings.title')}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-md border border-[#44403C] text-[#A8A29E]"
            aria-label={t('common.close')}
          >
            ✕
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <p className="mb-1 text-xs text-[#A8A29E]">{t('settings.language')}</p>
            <div className="flex flex-wrap gap-2">
              {SUPPORTED_LOCALES.map((loc) => (
                <button
                  key={loc.code}
                  type="button"
                  className={chip(locale === loc.code)}
                  onClick={() => setLocale(loc.code)}
                >
                  {loc.nativeLabel} ({loc.shortLabel})
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1 text-xs text-[#A8A29E]">{t('settings.defaultSpeed')}</p>
            <div className="flex gap-2">
              {([
                [1, t('settings.speed1')],
                [2, t('settings.speed2')],
                [0, t('settings.speedInstant')],
              ] as ReadonlyArray<readonly [PlaybackSpeed, string]>).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={chip(save.settings.playbackSpeed === val)}
                  onClick={() => updateSettings({ playbackSpeed: val })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1 text-xs text-[#A8A29E]">{t('settings.preferredMode')}</p>
            <div className="flex gap-2">
              {([
                ['standard', t('mode.standard')],
                ['surge', t('mode.surge')],
              ] as ReadonlyArray<readonly [BattleMode, string]>).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={chip(save.settings.preferredMode === val)}
                  onClick={() => updateSettings({ preferredMode: val })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1 text-xs text-[#A8A29E]">{t('settings.defaultLog')}</p>
            <div className="flex gap-2">
              <button
                type="button"
                className={chip(!save.settings.showCombatLog)}
                onClick={() => updateSettings({ showCombatLog: false })}
              >
                {t('settings.logCollapsed')}
              </button>
              <button
                type="button"
                className={chip(save.settings.showCombatLog)}
                onClick={() => updateSettings({ showCombatLog: true })}
              >
                {t('settings.logOpen')}
              </button>
            </div>
          </div>

          <div>
            <p className="mb-1 text-xs text-[#A8A29E]">{t('settings.audio')}</p>
            <div className="flex gap-2">
              <button
                type="button"
                className={chip(!save.settings.audioMuted)}
                onClick={() => updateSettings({ audioMuted: false })}
              >
                {t('settings.audioOn')}
              </button>
              <button
                type="button"
                className={chip(save.settings.audioMuted)}
                onClick={() => updateSettings({ audioMuted: true })}
              >
                {t('settings.audioMuted')}
              </button>
            </div>
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#7C5832]/70 bg-[#1C1917]/60 px-3 text-xs text-[#F5EBD6]">
            <input
              type="checkbox"
              checked={save.settings.unlockAllModesForTesting}
              onChange={(event) =>
                updateSettings({ unlockAllModesForTesting: event.target.checked })
              }
              className="h-4 w-4 accent-[#D97706]"
            />
            {t('settings.unlockAllModesForTesting')}
          </label>

          {!save.tutorial.skipped && (
            <button
              type="button"
              onClick={() => {
                endTutorial();
                onClose();
              }}
              className="min-h-[44px] w-full rounded-lg border border-[#F59E0B]/70 bg-[#1C1410] px-3 text-xs font-bold text-[#FDE68A]"
            >
              {t('tutorial.endBtn')}
            </button>
          )}
        </div>

        <div className="space-y-2 border-t border-[#44403C] pt-3">
          <h3 className="text-xs font-semibold uppercase text-[#A8A29E]">
            {t('settings.backupHeading')}
          </h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(false)} onClick={handleExport}>
              {t('settings.exportSave')}
            </button>
            <button type="button" className={chip(false)} onClick={handleImport}>
              {t('settings.importSave')}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] rounded-md border border-[#7F1D1D] bg-[#450A0A] px-3 text-xs text-[#FCA5A5]"
            >
              {confirmReset ? t('settings.resetSaveConfirm') : t('settings.resetSave')}
            </button>
          </div>
          <textarea
            value={backupText}
            onChange={(e) => setBackupText(e.target.value)}
            placeholder={t('settings.backupPlaceholder')}
            rows={4}
            className="w-full rounded-md border border-[#44403C] bg-[#1C1917] p-2 font-mono text-[11px] text-[#E7E5E4]"
          />
          {statusMsg && <p className="text-xs text-[#FDE68A]">{statusMsg}</p>}
        </div>
      </div>
    </div>
  );
}
