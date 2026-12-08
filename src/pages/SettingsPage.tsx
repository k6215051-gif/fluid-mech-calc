import React, { useRef, useState } from 'react';
import { CheckCircle2, Download, Save, Trash2, Upload } from 'lucide-react';
import {
  clearAllLabData,
  DEFAULT_LAB_SETTINGS,
  exportLabBackupJson,
  loadLabSettings,
  restoreLabBackupJson,
  saveLabSettings,
} from '../storage/labStorage';
import { LabSettings } from '../types/experiment';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<LabSettings>(() => loadLabSettings());
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    saveLabSettings(settings);
    setStatusMessage({ type: 'success', text: 'Laboratory profile settings saved.' });
  };

  const handleExportJson = () => {
    const json = exportLabBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fluid-mechanics-lab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMessage({ type: 'success', text: 'JSON backup downloaded successfully.' });
  };

  const handleRestoreJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = restoreLabBackupJson(text);
    setStatusMessage({
      type: res.ok ? 'success' : 'error',
      text: res.message,
    });
    if (res.ok) {
      setSettings(loadLabSettings());
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E9E3D7] pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#B58A3A]">
          Configuration • Backup & Restore
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#263238]">
          Settings & Data Management
        </h1>
        <p className="mt-1 text-sm text-[#718096]">
          Customize report header metadata, export JSON backups, restore saved lab sessions, or reset LocalStorage data.
        </p>
      </div>

      {statusMessage && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            statusMessage.type === 'success'
              ? 'border-[#36856B]/30 bg-[#36856B]/10 text-[#36856B]'
              : 'border-[#B83B3B]/35 bg-[#B83B3B]/10 text-[#7A1F1F]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage.text}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Lab Profile Settings */}
        <form
          onSubmit={handleSaveSettings}
          className="rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card"
        >
          <h2 className="text-base font-semibold text-[#263238]">
            Report Header & Lab Preferences
          </h2>
          <p className="mt-1 text-xs text-[#718096]">
            Printed on generated PDF laboratory reports.
          </p>

          <div className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#263238]">
                Laboratory Name
              </label>
              <input
                type="text"
                value={settings.labName}
                onChange={(e) => setSettings({ ...settings, labName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E9E3D7] px-3 py-2 text-sm text-[#263238] focus:border-[#B58A3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263238]">
                Department Name
              </label>
              <input
                type="text"
                value={settings.departmentName}
                onChange={(e) =>
                  setSettings({ ...settings, departmentName: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#E9E3D7] px-3 py-2 text-sm text-[#263238] focus:border-[#B58A3A] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#263238]">
                  Student Name (Optional)
                </label>
                <input
                  type="text"
                  value={settings.studentName}
                  onChange={(e) =>
                    setSettings({ ...settings, studentName: e.target.value })
                  }
                  placeholder="e.g., A. Sharma"
                  className="mt-1 w-full rounded-lg border border-[#E9E3D7] px-3 py-2 text-sm text-[#263238] focus:border-[#B58A3A] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263238]">
                  Roll Number / USN (Optional)
                </label>
                <input
                  type="text"
                  value={settings.rollNumber}
                  onChange={(e) =>
                    setSettings({ ...settings, rollNumber: e.target.value })
                  }
                  placeholder="e.g., AE21B042"
                  className="mt-1 w-full rounded-lg border border-[#E9E3D7] px-3 py-2 text-sm text-[#263238] focus:border-[#B58A3A] focus:outline-none"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-medium text-[#263238]">
              <input
                type="checkbox"
                checked={settings.showIllustrativeBadges}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    showIllustrativeBadges: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded border-[#E9E3D7] accent-[#B58A3A]"
              />
              Show illustrative placeholder notices on default experiment readings
            </label>
          </div>

          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#B58A3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8F6A26]"
            >
              <Save className="h-4 w-4" />
              Save Preferences
            </button>
            <button
              type="button"
              onClick={() => {
                setSettings(DEFAULT_LAB_SETTINGS);
                saveLabSettings(DEFAULT_LAB_SETTINGS);
                setStatusMessage({
                  type: 'success',
                  text: 'Restored default lab settings.',
                });
              }}
              className="rounded-lg border border-[#E9E3D7] px-3.5 py-2 text-xs font-medium text-[#718096] hover:text-[#263238]"
            >
              Reset Defaults
            </button>
          </div>
        </form>

        {/* JSON Backup, Restore & Clear Data */}
        <div className="space-y-4 rounded-xl border border-[#E9E3D7] bg-white p-5 shadow-card">
          <div>
            <h2 className="text-base font-semibold text-[#263238]">
              JSON Backup & Restore
            </h2>
            <p className="mt-1 text-xs text-[#718096]">
              Export all saved observations, calculation history, and settings as a portable JSON file, or restore from a previous backup.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 rounded-lg bg-[#263238] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1a2327]"
            >
              <Download className="h-4 w-4 text-[#F4E8C8]" />
              Download JSON Backup
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E9E3D7] bg-[#FAF9F6] px-4 py-2.5 text-xs font-semibold text-[#263238] hover:border-[#B58A3A]"
            >
              <Upload className="h-4 w-4 text-[#B58A3A]" />
              Restore from JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreJson}
              className="hidden"
            />
          </div>

          <div className="mt-6 border-t border-[#E9E3D7] pt-5">
            <h3 className="text-sm font-semibold text-[#263238]">
              Clear All Laboratory Data
            </h3>
            <p className="mt-1 text-xs text-[#718096]">
              Permanently erases all saved observations, calculation runs, and recent history from LocalStorage.
            </p>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#D49A35]/60 bg-[#F4E8C8]/45 px-4 py-2 text-xs font-semibold text-[#7A5618] hover:bg-[#F4E8C8]"
            >
              <Trash2 className="h-4 w-4" />
              Clear All Data
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Clear All Laboratory Data?"
        description="This action permanently deletes all saved observations and calculation history across every experiment. Export a JSON backup first if you wish to keep your records."
        confirmLabel="Yes, Clear All Data"
        onConfirm={() => {
          clearAllLabData();
          setConfirmResetOpen(false);
          setStatusMessage({
            type: 'success',
            text: 'All LocalStorage observations and calculation history cleared.',
          });
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};
