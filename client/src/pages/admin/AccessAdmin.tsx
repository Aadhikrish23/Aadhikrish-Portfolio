import { useCallback, useEffect, useState } from "react";
import { PiArrowCounterClockwise, PiCopy, PiTrash } from "react-icons/pi";
import accessApi, { type AccessKey, type AssistantChange } from "../../APIServices/access.api";
import ConfirmDialog from "../../components/admin/ConfirmDialog";
import { Badge, Button, Empty, Field, IconButton, Loading, PageHeader, fieldClass } from "../../components/admin/ui";
import { useToast } from "../../context/toast.context";
import { getErrorMessage } from "../../utils/errors";

const MCP_URL = `${import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"}/mcp`;
const when = (date?: string) =>
  date ? new Date(date).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "never";

export default function AccessAdmin() {
  const { notify } = useToast();
  const [keys, setKeys] = useState<AccessKey[]>([]);
  const [changes, setChanges] = useState<AssistantChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [fresh, setFresh] = useState<{ name: string; key: string } | null>(null);
  const [toRevoke, setToRevoke] = useState<AccessKey | null>(null);
  const [undoing, setUndoing] = useState("");

  const load = useCallback(async () => {
    try {
      const [k, c] = await Promise.all([accessApi.getKeys(), accessApi.getChanges()]);
      setKeys(k.data);
      setChanges(c.data);
      setLoadError("");
    } catch (err) {
      setLoadError(getErrorMessage(err, "Could not load AI access."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await accessApi.createKey(name);
      setFresh(res.data);
      setName("");
      await load();
    } catch (err) {
      notify(getErrorMessage(err, "Could not create the key."), "error");
    } finally {
      setCreating(false);
    }
  };

  const revoke = async () => {
    if (!toRevoke) return;
    try {
      await accessApi.revokeKey(toRevoke._id);
    } catch (err) {
      notify(getErrorMessage(err, "Could not revoke the key."), "error");
      throw err;
    }
    notify("Key revoked", "success");
    setToRevoke(null);
    await load();
  };

  const undo = async (change: AssistantChange) => {
    setUndoing(change._id);
    try {
      await accessApi.undoChange(change._id);
      notify("Change undone", "success");
      await load();
    } catch (err) {
      notify(getErrorMessage(err, "Could not undo that change."), "error");
    } finally {
      setUndoing("");
    }
  };

  const copy = (text: string) =>
    navigator.clipboard.writeText(text).then(
      () => notify("Copied", "success"),
      () => notify("Could not copy. Select the text instead.", "error"),
    );

  const command = fresh
    ? `claude mcp add --scope user --transport http portfolio ${MCP_URL} --header "Authorization: Bearer ${fresh.key}"`
    : "";

  return (
    <div className="space-y-10">
      <PageHeader title="AI access" description="Let Claude or another assistant edit your portfolio. Each gets its own key." />

      <section className="space-y-4">
        <form onSubmit={create} className="flex flex-wrap items-end gap-3">
          <div className="min-w-60 flex-1">
            <Field label="New key" htmlFor="key-name" hint="Name it after the assistant">
              <input
                id="key-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Claude Code, Hina"
                maxLength={40}
                className={fieldClass}
              />
            </Field>
          </div>
          <Button type="submit" variant="primary" loading={creating} disabled={name.trim().length < 2}>
            Create key
          </Button>
        </form>

        {fresh && (
          <div className="space-y-3 border border-accent/70 bg-accent/10 p-4">
            <p className="text-fg">
              Key for <strong>{fresh.name}</strong>. Copy it now: it is not shown again.
            </p>
            {[
              ["Key", fresh.key],
              ["Server address", MCP_URL],
              ["Claude Code command", command],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-sm text-muted">{label}</p>
                <div className="flex items-start gap-2">
                  <code className="min-w-0 flex-1 break-all border border-line bg-canvas p-2 text-sm">{value}</code>
                  <IconButton label={`Copy ${label.toLowerCase()}`} onClick={() => copy(value)}>
                    <PiCopy className="h-5 w-5" aria-hidden="true" />
                  </IconButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {loading ? (
        <Loading />
      ) : loadError ? (
        <Empty title="Couldn't load AI access" body={loadError} action={<Button onClick={() => void load()}>Try again</Button>} />
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="font-display text-2xl text-fg">Keys</h2>
            {keys.length === 0 ? (
              <p className="text-muted">No keys yet, so no assistant can edit your site.</p>
            ) : (
              <ul className="divide-y divide-line border border-line">
                {keys.map((k) => (
                  <li key={k._id} className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-fg">{k.name}</p>
                      <p className="text-sm text-subtle">
                        ends in {k.hint} · last used {when(k.lastUsedAt)}
                      </p>
                    </div>
                    <IconButton label={`Revoke ${k.name}`} onClick={() => setToRevoke(k)}>
                      <PiTrash className="h-5 w-5" aria-hidden="true" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-2xl text-fg">Recent changes</h2>
            {changes.length === 0 ? (
              <p className="text-muted">Nothing has been changed by an assistant.</p>
            ) : (
              <ul className="divide-y divide-line border border-line">
                {changes.map((c) => (
                  <li key={c._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="text-fg">{c.summary}</p>
                      <p className="text-sm text-subtle">
                        {c.client} · {when(c.createdAt)}
                      </p>
                    </div>
                    {c.undone ? (
                      <Badge>undone</Badge>
                    ) : (
                      <Button variant="ghost" loading={undoing === c._id} onClick={() => undo(c)}>
                        <PiArrowCounterClockwise className="h-4 w-4" aria-hidden="true" /> Undo
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <ConfirmDialog
        open={toRevoke !== null}
        title="Revoke key"
        confirmLabel="Revoke"
        message={`Revoke "${toRevoke?.name ?? ""}"? That assistant stops working until you give it a new key.`}
        onConfirm={revoke}
        onCancel={() => setToRevoke(null)}
      />
    </div>
  );
}
