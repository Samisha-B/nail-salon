import { asc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { addOns, serviceCategories, services } from "@/db/schema";
import ActionForm, { SubmitButton } from "@/components/admin/ActionForm";
import DialogButton from "@/components/admin/DialogButton";
import { ModalCancel } from "@/components/admin/Modal";
import { Badge, Notice, PageHeader, Stat } from "@/components/admin/ui";
import { addCategory, saveAddOn, saveService } from "./actions";

export const dynamic = "force-dynamic";

const rupees = (p: number) => `\u20b9${(p / 100).toLocaleString("en-IN")}`;

type Cat = typeof serviceCategories.$inferSelect;
type Svc = typeof services.$inferSelect;
type AddOn = typeof addOns.$inferSelect;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-3 rounded-xl border border-mauve/50 p-4 sm:grid-cols-2">
      <legend className="eyebrow px-2 text-[0.62rem] text-orchid">{title}</legend>
      {children}
    </fieldset>
  );
}

function ServiceForm({ cats, s }: { cats: Cat[]; s?: Svc }) {
  const id = s ? `s${s.id}` : "new";
  return (
    <ActionForm action={saveService} className="space-y-4" successText={s ? "Changes saved." : "Service added."} resetOnSuccess={!s}>
      {s && <input type="hidden" name="id" value={s.id} />}
      <Group title="Basic information">
        <div className="sm:col-span-2">
          <label className="label" htmlFor={`${id}-name`}>Service name</label>
          <input id={`${id}-name`} name="name" required defaultValue={s?.name} className="field" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor={`${id}-cat`}>Category</label>
          <select id={`${id}-cat`} name="categoryId" defaultValue={s?.categoryId} className="field">
            {cats.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor={`${id}-desc`}>Description</label>
          <textarea id={`${id}-desc`} name="description" rows={3} defaultValue={s?.description ?? ""} className="field" />
          <span className="hint">Shown to clients on the Services page.</span>
        </div>
      </Group>

      <Group title="Pricing and time">
        <div>
          <label className="label" htmlFor={`${id}-price`}>Price (\u20b9)</label>
          <input id={`${id}-price`} name="priceRupees" type="number" min="0" step="1" required defaultValue={s ? s.pricePaise / 100 : undefined} className="field" />
        </div>
        <div>
          <label className="label" htmlFor={`${id}-dur`}>Duration (min)</label>
          <input id={`${id}-dur`} name="durationMin" type="number" min="5" step="5" required defaultValue={s?.durationMin} className="field" />
        </div>
        <div>
          <label className="label" htmlFor={`${id}-buf`}>Buffer after (min)</label>
          <input id={`${id}-buf`} name="bufferMin" type="number" min="0" required defaultValue={s?.bufferMin ?? 10} className="field" />
          <span className="hint">Time kept free before the next client.</span>
        </div>
      </Group>

      <Group title="Deposit">
        <div>
          <label className="label" htmlFor={`${id}-dt`}>Deposit type</label>
          <select id={`${id}-dt`} name="depositType" defaultValue={s?.depositType ?? "percent"} className="field">
            <option value="percent">Percent of price</option>
            <option value="fixed">Fixed amount (\u20b9)</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor={`${id}-dv`}>Deposit value (% or \u20b9)</label>
          <input
            id={`${id}-dv`}
            name="depositValue"
            type="number"
            min="0"
            required
            defaultValue={s ? (s.depositType === "fixed" ? s.depositValue / 100 : s.depositValue) : 30}
            className="field"
          />
        </div>
      </Group>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={s?.active ?? true} className="h-4 w-4 accent-[#4A355B]" /> Active (shown on the website and in booking)
      </label>

      <div className="flex justify-end gap-3 border-t border-mauve/30 pt-4">
        <ModalCancel />
        <SubmitButton pendingText={s ? "Saving..." : "Adding..."}>{s ? "Save changes" : "Add service"}</SubmitButton>
      </div>
    </ActionForm>
  );
}

function AddOnForm({ a }: { a?: AddOn }) {
  const id = a ? `a${a.id}` : "newa";
  return (
    <ActionForm action={saveAddOn} className="space-y-4" successText={a ? "Changes saved." : "Add-on added."} resetOnSuccess={!a}>
      {a && <input type="hidden" name="id" value={a.id} />}
      <Group title="Add-on details">
        <div className="sm:col-span-2">
          <label className="label" htmlFor={`${id}-name`}>Name</label>
          <input id={`${id}-name`} name="name" required defaultValue={a?.name} className="field" />
        </div>
        <div>
          <label className="label" htmlFor={`${id}-price`}>Price (\u20b9)</label>
          <input id={`${id}-price`} name="priceRupees" type="number" min="0" required defaultValue={a ? a.pricePaise / 100 : undefined} className="field" />
        </div>
        <div>
          <label className="label" htmlFor={`${id}-dur`}>Extra time (min)</label>
          <input id={`${id}-dur`} name="durationMin" type="number" min="0" required defaultValue={a?.durationMin ?? 0} className="field" />
        </div>
      </Group>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={a?.active ?? true} className="h-4 w-4 accent-[#4A355B]" /> Active
      </label>
      <div className="flex justify-end gap-3 border-t border-mauve/30 pt-4">
        <ModalCancel />
        <SubmitButton>{a ? "Save changes" : "Add add-on"}</SubmitButton>
      </div>
    </ActionForm>
  );
}

export default async function ServicesAdminPage() {
  const { db, close } = getDb();
  let cats: Cat[] = [];
  let svcs: Svc[] = [];
  let adds: AddOn[] = [];
  let error = false;
  try {
    cats = await db.select().from(serviceCategories).orderBy(asc(serviceCategories.sortOrder), asc(serviceCategories.name));
    svcs = await db.select().from(services).orderBy(asc(services.sortOrder), asc(services.name));
    adds = await db.select().from(addOns).orderBy(asc(addOns.sortOrder), asc(addOns.name));
  } catch {
    error = true;
  } finally {
    await close();
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Services"
        description="The treatments clients can book. Changes appear on the website and in booking straight away."
        actions={
          <>
            <DialogButton label="Add category" title="Add a category" className="btn btn-secondary btn-sm">
              <ActionForm action={addCategory} className="space-y-4" successText="Category added." resetOnSuccess>
                <div>
                  <label className="label" htmlFor="cat-name">Category name</label>
                  <input id="cat-name" name="name" required placeholder="For example, Gel" className="field" />
                </div>
                <div className="flex justify-end gap-3 border-t border-mauve/30 pt-4">
                  <ModalCancel />
                  <SubmitButton pendingText="Adding...">Add category</SubmitButton>
                </div>
              </ActionForm>
            </DialogButton>
            <DialogButton label="Add add-on" title="Add an add-on" className="btn btn-secondary btn-sm">
              <AddOnForm />
            </DialogButton>
            {cats.length > 0 && (
              <DialogButton label="+ Add service" title="Add a service" className="btn btn-primary btn-sm" wide>
                <ServiceForm cats={cats} />
              </DialogButton>
            )}
          </>
        }
      />

      {error && <Notice tone="bad">Could not load services right now. Check your connection and refresh the page.</Notice>}

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Services" value={svcs.length} />
        <Stat label="Shown on site" value={svcs.filter((s) => s.active).length} />
        <Stat label="Categories" value={cats.length} />
        <Stat label="Add-ons" value={adds.length} />
      </div>

      {cats.length === 0 ? (
        !error && (
          <div className="rounded-2xl border border-dashed border-mauve p-10 text-center">
            <p className="font-serif text-2xl">No categories yet</p>
            <p className="mt-1 text-sm text-plum/70">Add a category first, then you can add services to it.</p>
          </div>
        )
      ) : (
        <div className="space-y-8">
          {cats.map((c) => {
            const list = svcs.filter((s) => s.categoryId === c.id);
            return (
              <section key={c.id} aria-label={c.name}>
                <h2 className="mb-3 flex items-baseline gap-3 font-serif text-2xl font-medium">
                  {c.name}
                  <span className="text-sm font-normal text-plum/60">{list.length}</span>
                </h2>
                {list.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-mauve/60 p-4 text-sm text-plum/60">No services in this category yet.</p>
                ) : (
                  <ul className="divide-y divide-mauve/30 overflow-hidden rounded-2xl border border-mauve/40 bg-white">
                    {list.map((s) => (
                      <li key={s.id} className="flex flex-wrap items-center gap-4 p-4 transition hover:bg-petal/10">
                        <div className="min-w-0 flex-1">
                          <p className={`flex flex-wrap items-center gap-2 font-medium ${s.active ? "" : "opacity-60"}`}>
                            {s.name}
                            <Badge tone={s.active ? "green" : "mauve"}>{s.active ? "Shown" : "Hidden"}</Badge>
                          </p>
                          {s.description && <p className="mt-0.5 line-clamp-1 text-sm text-plum/65">{s.description}</p>}
                        </div>
                        <div className="text-right">
                          <p className="font-serif text-2xl leading-none">{rupees(s.pricePaise)}</p>
                          <p className="mt-1 text-xs text-plum/60">
                            {s.durationMin} min \u00b7 deposit {s.depositType === "fixed" ? rupees(s.depositValue) : `${s.depositValue}%`}
                          </p>
                        </div>
                        <DialogButton label="Edit" title={`Edit ${s.name}`} className="btn btn-secondary btn-sm" wide>
                          <ServiceForm cats={cats} s={s} />
                        </DialogButton>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      <section className="mt-10" aria-label="Add-ons">
        <h2 className="mb-3 flex items-baseline gap-3 font-serif text-2xl font-medium">
          Add-ons
          <span className="text-sm font-normal text-plum/60">{adds.length}</span>
        </h2>
        {adds.length === 0 ? (
          <p className="rounded-xl border border-dashed border-mauve/60 p-4 text-sm text-plum/60">No add-ons yet.</p>
        ) : (
          <ul className="divide-y divide-mauve/30 overflow-hidden rounded-2xl border border-mauve/40 bg-white">
            {adds.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-4 p-4 transition hover:bg-petal/10">
                <p className={`flex min-w-0 flex-1 flex-wrap items-center gap-2 font-medium ${a.active ? "" : "opacity-60"}`}>
                  {a.name}
                  <Badge tone={a.active ? "green" : "mauve"}>{a.active ? "Shown" : "Hidden"}</Badge>
                </p>
                <div className="text-right">
                  <p className="font-serif text-2xl leading-none">{rupees(a.pricePaise)}</p>
                  <p className="mt-1 text-xs text-plum/60">+{a.durationMin} min</p>
                </div>
                <DialogButton label="Edit" title={`Edit ${a.name}`} className="btn btn-secondary btn-sm">
                  <AddOnForm a={a} />
                </DialogButton>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
