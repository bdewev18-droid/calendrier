import { useEffect, useState, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  Save,
  Upload,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  Download,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Film,
  Settings,
} from 'lucide-react';
import type { CalendarConfig, DayEntry, MediaItem } from '../types/calendar';
import { getMediaRenderInfo } from '../utils/mediaUrl';
import { DayModal } from './DayModal';

interface AdminPageProps {
  config: CalendarConfig;
  onConfigSaved: (next: CalendarConfig) => void;
  onNavigateHome: () => void;
}

export function AdminPage({
  config,
  onConfigSaved,
  onNavigateHome,
}: AdminPageProps) {
  const [draft, setDraft] = useState<CalendarConfig>(config);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [localApiAvailable, setLocalApiAvailable] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [showGlobalSettings, setShowGlobalSettings] = useState(false);
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaType, setNewMediaType] = useState<'image' | 'video'>('image');
  const [previewEntry, setPreviewEntry] = useState<DayEntry | null>(null);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setLocalApiAvailable(Boolean(d?.ok)))
      .catch(() => setLocalApiAvailable(false));
  }, []);

  const currentDay =
    draft.days.find((d) => d.day === selectedDay) ?? draft.days[0];

  const updateDay = (patch: Partial<DayEntry>) => {
    setDraft((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.day === selectedDay ? { ...d, ...patch } : d
      ),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      if (localApiAvailable) {
        const res = await fetch('/api/save-calendar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(draft),
        });
        if (!res.ok) throw new Error('Échec de la sauvegarde locale');
        onConfigSaved(draft);
        setStatusMsg({
          type: 'success',
          text: 'Enregistré dans public/data/calendar.json ! Quand tout est prêt, dites-le moi pour publier sur GitHub Pages.',
        });
      } else {
        onConfigSaved(draft);
        setStatusMsg({
          type: 'error',
          text: 'Mode statique détecté : utilisez "Exporter JSON" ou lancez l’app en local sur la machine Steam pour enregistrer directement.',
        });
      }
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: `Erreur lors de l'enregistrement : ${String(err)}`,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (!localApiAvailable) {
      setStatusMsg({
        type: 'error',
        text: 'L’upload de fichiers locaux nécessite de lancer le serveur local (npm run dev) sur la machine Steam.',
      });
      return;
    }

    setUploading(true);
    setStatusMsg(null);
    const added: MediaItem[] = [];

    try {
      for (const file of Array.from(files)) {
        const dataUrl = await readFileAsDataUrl(file);
        const res = await fetch('/api/upload-media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            day: selectedDay,
            filename: file.name,
            dataUrl,
          }),
        });
        if (!res.ok) throw new Error(`Upload échoué pour ${file.name}`);
        const data = (await res.json()) as { ok: boolean; url: string };
        const isVideo = file.type.startsWith('video/');
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          type: isVideo ? 'video' : 'image',
          url: data.url,
          caption: '',
        });
      }

      const nextMedia = [...currentDay.media, ...added];
      const nextDraft: CalendarConfig = {
        ...draft,
        days: draft.days.map((d) =>
          d.day === selectedDay ? { ...d, media: nextMedia } : d
        ),
      };
      setDraft(nextDraft);

      // Auto-save calendar.json after upload so media references are never lost
      await fetch('/api/save-calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextDraft),
      });
      onConfigSaved(nextDraft);
      setStatusMsg({
        type: 'success',
        text: `${added.length} fichier(s) ajouté(s) au Jour ${selectedDay} et enregistré(s) !`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: `Erreur d'upload : ${String(err)}`,
      });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddExternalUrl = () => {
    const trimmed = newMediaUrl.trim();
    if (!trimmed) return;
    const item: MediaItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: newMediaType,
      url: trimmed,
      caption: '',
    };
    updateDay({ media: [...currentDay.media, item] });
    setNewMediaUrl('');
  };

  const moveMedia = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= currentDay.media.length) return;
    const copy = [...currentDay.media];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    updateDay({ media: copy });
  };

  const removeMedia = (id: string) => {
    updateDay({ media: currentDay.media.filter((m) => m.id !== id) });
  };

  const updateMediaCaption = (id: string, caption: string) => {
    updateDay({
      media: currentDay.media.map((m) => (m.id === id ? { ...m, caption } : m)),
    });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'calendar.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#07130f] text-[#f6f1e7]">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-30 border-b border-[#d4af37]/20 bg-[#081611]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-[#f6f1e7] transition hover:border-[#d4af37]/50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Retour au calendrier</span>
            </button>
            <div>
              <h1 className="font-serif-editorial text-xl font-semibold text-[#f7e7b4] sm:text-2xl">
                Administration • Calendrier {draft.year}
              </h1>
              <p className="text-[11px] text-[#f6f1e7]/60">
                {localApiAvailable
                  ? 'Connecté au stockage local (machine Steam) — sauvegarde directe active'
                  : 'Mode lecture / export JSON (lancez en local pour uploader des fichiers)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGlobalSettings((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs hover:border-[#d4af37]/50"
            >
              <Settings className="h-3.5 w-3.5 text-[#d4af37]" />
              <span>Paramètres</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs hover:border-[#d4af37]/50"
            >
              <Download className="h-3.5 w-3.5 text-[#d4af37]" />
              <span>Exporter JSON</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4af37] px-4 py-2 text-xs font-semibold text-[#07130f] shadow-[0_0_20px_rgba(212,175,55,0.35)] transition hover:bg-[#e5c158] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? 'Enregistrement…' : 'Enregistrer'}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {statusMsg && (
          <div
            className={`mb-5 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
              statusMsg.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
                : 'border-amber-500/40 bg-amber-950/50 text-amber-200'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {showGlobalSettings && (
          <div className="mb-6 grid gap-4 rounded-2xl border border-[#d4af37]/25 bg-[#0c1f18] p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-[#f6f1e7]/70">
                Prénom affiché
              </label>
              <input
                type="text"
                value={draft.recipientName}
                onChange={(e) =>
                  setDraft({ ...draft, recipientName: e.target.value })
                }
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#f6f1e7]/70">
                Année
              </label>
              <input
                type="number"
                value={draft.year}
                onChange={(e) =>
                  setDraft({ ...draft, year: Number(e.target.value) || 2026 })
                }
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#f6f1e7]/70">
                Heure de déverrouillage (0-23)
              </label>
              <input
                type="number"
                min={0}
                max={23}
                value={draft.unlockHour}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    unlockHour: Math.max(0, Math.min(23, Number(e.target.value))),
                  })
                }
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#f6f1e7]/70">
                Sous-titre d&apos;accueil
              </label>
              <input
                type="text"
                value={draft.subtitle}
                onChange={(e) =>
                  setDraft({ ...draft, subtitle: e.target.value })
                }
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-sm text-white focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Day selector */}
          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-[#d4af37]/20 bg-[#0b1c16] p-4">
              <h2 className="mb-3 text-xs font-semibold tracking-widest text-[#d4af37] uppercase">
                Les 24 jours
              </h2>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-3">
                {draft.days.map((d) => {
                  const active = d.day === selectedDay;
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => setSelectedDay(d.day)}
                      className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition ${
                        active
                          ? 'border-[#d4af37] bg-[#d4af37]/20 text-[#f7e7b4]'
                          : 'border-white/10 bg-black/20 text-[#f6f1e7]/75 hover:border-[#d4af37]/40'
                      }`}
                    >
                      <span className="font-serif-editorial text-xl font-semibold">
                        {String(d.day).padStart(2, '0')}
                      </span>
                      <span className="mt-0.5 text-[10px] text-[#f6f1e7]/50">
                        {d.media.length > 0
                          ? `${d.media.length} média${d.media.length > 1 ? 's' : ''}`
                          : 'Texte seul'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Day editor */}
          <main className="lg:col-span-8">
            <div className="rounded-2xl border border-[#d4af37]/25 bg-[#0b1c16] p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <span className="text-xs tracking-widest text-[#d4af37] uppercase">
                    Édition du
                  </span>
                  <h2 className="font-serif-editorial text-3xl font-semibold text-[#f6f1e7]">
                    {selectedDay} Décembre {draft.year}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewEntry(currentDay)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-[#d4af37]/10 px-3.5 py-2 text-xs font-medium text-[#f7e7b4] transition hover:bg-[#d4af37]/20"
                >
                  <Eye className="h-4 w-4" />
                  <span>Tester l&apos;ouverture</span>
                </button>
              </div>

              {/* Title & Message */}
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#f6f1e7]/80">
                    Titre de la surprise
                  </label>
                  <input
                    type="text"
                    value={currentDay.title}
                    onChange={(e) => updateDay({ title: e.target.value })}
                    placeholder="Ex: Douceur d'hiver…"
                    className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#f6f1e7]/80">
                    Message pour {draft.recipientName}
                  </label>
                  <textarea
                    rows={4}
                    value={currentDay.message}
                    onChange={(e) => updateDay({ message: e.target.value })}
                    placeholder="Écrivez votre mot doux pour ce jour…"
                    className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm leading-relaxed text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              </div>

              {/* Media Carousel Section */}
              <div className="mt-7 border-t border-white/10 pt-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#f7e7b4]">
                      Photos & Vidéos (Mode Carrousel)
                    </h3>
                    <p className="text-xs text-[#f6f1e7]/60">
                      Ajoutez une ou plusieurs photos/vidéos depuis cette machine ou par URL.
                    </p>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#d4af37]/20 border border-[#d4af37]/50 px-4 py-2 text-xs font-medium text-[#f7e7b4] transition hover:bg-[#d4af37]/30">
                    <Upload className="h-4 w-4" />
                    <span>
                      {uploading ? 'Importation…' : 'Ajouter photos / vidéos'}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/*,video/*"
                      onChange={handleFileUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Add external URL */}
                <div className="mb-5 flex flex-wrap gap-2">
                  <select
                    value={newMediaType}
                    onChange={(e) =>
                      setNewMediaType(e.target.value as 'image' | 'video')
                    }
                    className="rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                  >
                    <option value="image">Image (URL)</option>
                    <option value="video">Vidéo (URL)</option>
                  </select>
                  <input
                    type="url"
                    value={newMediaUrl}
                    onChange={(e) => setNewMediaUrl(e.target.value)}
                    placeholder="https://… (optionnel si vous importez des fichiers)"
                    className="min-w-[220px] flex-1 rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddExternalUrl}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs hover:border-[#d4af37]/50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Ajouter URL</span>
                  </button>
                </div>

                {/* Media List */}
                {currentDay.media.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-8 text-center text-xs text-[#f6f1e7]/50">
                    Aucun média pour le moment. Cliquez sur &laquo; Ajouter photos / vidéos &raquo; pour créer votre carrousel.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {currentDay.media.map((item, idx) => {
                      const info = getMediaRenderInfo(item.url, item.type);
                      return (
                      <div
                        key={item.id}
                        className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-black/25 p-3 sm:flex-row sm:items-center"
                      >
                        <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black">
                          {info.thumbnailUrl ? (
                            <img
                              src={info.thumbnailUrl}
                              alt={item.caption || ''}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : info.kind === 'video' ? (
                            <video
                              src={info.src}
                              preload="metadata"
                              muted
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <img
                              src={info.src}
                              alt={item.caption || ''}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          )}
                          <span className="absolute top-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-[#f7e7b4]">
                            {item.type === 'video' ? (
                              <Film className="inline h-3 w-3" />
                            ) : (
                              <ImageIcon className="inline h-3 w-3" />
                            )}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <p className="truncate text-[11px] text-[#f6f1e7]/50">
                            {item.url}
                          </p>
                          <input
                            type="text"
                            value={item.caption || ''}
                            onChange={(e) =>
                              updateMediaCaption(item.id, e.target.value)
                            }
                            placeholder="Légende optionnelle…"
                            className="w-full rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 text-xs text-white focus:border-[#d4af37] focus:outline-none"
                          />
                        </div>

                        <div className="flex items-center gap-1 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => moveMedia(idx, -1)}
                            disabled={idx === 0}
                            className="rounded-lg border border-white/10 p-1.5 text-white/70 hover:border-[#d4af37]/50 disabled:opacity-30"
                            title="Monter"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveMedia(idx, 1)}
                            disabled={idx === currentDay.media.length - 1}
                            className="rounded-lg border border-white/10 p-1.5 text-white/70 hover:border-[#d4af37]/50 disabled:opacity-30"
                            title="Descendre"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeMedia(item.id)}
                            className="rounded-lg border border-red-500/25 p-1.5 text-red-300 hover:bg-red-500/20"
                            title="Supprimer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>

      <DayModal
        entry={previewEntry}
        recipientName={draft.recipientName}
        year={draft.year}
        isFirstOpen={true}
        onClose={() => setPreviewEntry(null)}
      />
    </div>
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
