import { asc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { addOns, serviceCategories, services } from "@/db/schema";
import ActionForm, { SubmitButton } from "@/components/admin/ActionForm";
import { addCategory, saveAddOn, saveService } from "./actions";

export const dynamic = "force-dynamic";

const input = "mt-1 w-full rounded-lg border border-[#C9A8B8] bg-white px-3 py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4A355B]";
const rupees = (p: number) => `₹${(p / 100).toLocaleString("en-IN")}`;

type Cat = typeof serviceCategories.$inferSelect;
type Svc = typeof services.$inferSelect;
type AddOn = typeof addOns.$inferSelect;

function Chip({ on }: { on: boolean }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider ${on ? "bg-green-100 text-green-900" : "bg-[#C9A8B8]/40"}`}>
      {on ? "Shown" : "Hidden"}
    </span>
  );
}

function ServiceForm({ cats, s }: { cats: Cat[]; s?: Svc }) {
  return (
    <ActionForm action={saveService} className="grid gap-3 sm:grid-cols-2" successText={s ? "Changes saved." : "Service added."} resetOnSuccess={!s}>
      {s && <input type="hidden" name="id" value={s.id} />}
      <label className="text-xs sm:col-span-2">
        Name
        <input name="name" required defaultValue={s?.name} className={input} />
      </label>
      <label className="text-xs">
        Category
        <select name="categoryId" defaultValue={s?.categoryId} className={input}>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>
      <label className="text-xs">
        Price (₹)
        <input name="priceRupees" type="number" min="0" step="1" required defaultValue={s ? s.pricePaise / 100 : undefined} className={input} />
      </label>
      <label className="text-xs">
        Duration (min)
        <input name="durationMin" type="number" min="5" step="5" required defaultValue={s?.durationMin} className={input} />
      </label>
      <label className="text-xs">
        Buffer after (min)
        <input name="bufferMin" type="number" min="0" required defaultValue={s?.bufferMin ?? 10} className={input} />
      </label>
      <label className="text-xs">
        Deposit type
        <select name="depositType" defaultValue={s?.depositType ?? "percent"} className={input}>
          <option value="percent">Percent of price</option>
          <option value="fixed">Fixed amount (₹)</option>
        </select>
      </label>
      <label className="text-xs">
        Deposit value (% or ₹)
        <input
          name="depositValue"
          type="number"
          min="0"
          required
          defaultValue={s ? (s.depositType === "fixed" ? s.depositValue / 100 : s.depositValue) : 30}
          className={input}
        />
      </label>
      <label className="text-xs sm:col-span-2">
        Description
        <textarea name="description" rows={2} defaultValue={s?.description ?? ""} className={input} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={s?.active ?? true} /> Active (shown on site)
      </label>
      <div className="sm:col-span-2">
        <SubmitButton>{s ? "Save changes" : "Add service"}</SubmitButton>
      </div>
    </ActionForm>
  );
}

function AddOnForm({ a }: { a?: AddOn }) {
  return (
    <ActionForm action={saveAddOn} className="grid gap-3 sm:grid-cols-3" successText={a ? "Changes saved." : "Add-on added."} resetOnSuccess={!a}>
      {a && <input type="hidden" name="id" value={a.id} />}
      <label className="text-xs">
        Name
        <input name="name" required defaultValue={a?.name} className={input} />
      </label>
      <label className="text-xs">
        Price (₹)
        <input name="priceRupees" type="number" min="0" required defaultValue={a ? a.pricePaise / 100 : undefined} className={input} />
      </label>
      <label className="text-xs">
        Extra time (min)
        <input name="durationMin" type="number" min="0" required defaultValue={a?.durationMin ?? 0} className={input} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={a?.active ?? true} /> Active
      </label>
      <div className="sm:col-span-3">
        <SubmitButton>{a ? "Save" : "Add add-on"}</SubmitButton>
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
    <div className="mx-auto max-w-4xl space-y-10">
      <div>
        <h1 className="font-serif text-3xl">Services</h1>
        <p className="text-sm opacity-70">{svcs.length} services in {cats.length} categories, {adds.length} add-ons. Changes appear on the website straight away.</p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          Could not load services right now. Check your connection and refresh the page.
        </div>
      )}

      <section className="rounded-2xl bg-[#C9A8B8]/20 p-5">
        <h2 className="mb-3 font-serif text-xl">Add a category</h2>
        <ActionForm action={addCategory} className="flex flex-wrap items-end gap-3" successText="Category added." resetOnSuccess>
          <label className="min-w-[12rem] flex-1 text-xs">
            Category name
            <input name="name" required placeholder="For example, Gel" className={input} />
          </label>
          <SubmitButton pendingText="Adding...">Add</SubmitButton>
        </ActionForm>
      </section>

      {cats.length === 0 ? (
        !error && <p className="rounded-xl border border-dashed border-[#C9A8B8] p-5 text-sm opacity-70">Add a category first, then you can add services to it.</p>
      ) : (
        <section className="rounded-2xl bg-[#BFA2DC]/20 p-5">
          <h2 className="mb-3 font-serif text-xl">Add a service</h2>
          <ServiceForm cats={cats} />
        </section>
      )}

      {cats.map((c) => {
        const list = svcs.filter((s) => s.categoryId === c.id);
        return (
          <section key={c.id}>
            <h2 className="mb-3 font-serif text-xl">{c.name} <span className="text-sm opacity-60">({list.length})</span></h2>
            {list.length === 0 ? (
              <p className="text-sm opacity-60">No services yet.</p>
            ) : (
              <ul className="space-y-2">
                {list.map((s) => (
                  <li key={s.id} className="rounded-xl border border-[#C9A8B8]/60 bg-white p-4">
                    <details>
                      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3">
                        <span className="flex items-center gap-2">
                          <span className={s.active ? "" : "opacity-50"}>{s.name}</span>
                          <Chip on={s.active} />
                        </span>
                        <span className="text-sm">{rupees(s.pricePaise)} · {s.durationMin} min</span>
                      </summary>
                      <div className="mt-4">
                        <ServiceForm cats={cats} s={s} />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <section>
        <h2 className="mb-3 font-serif text-xl">Add-ons <span className="text-sm opacity-60">({adds.length})</span></h2>
        {adds.length === 0 ? (
          <p className="mb-4 text-sm opacity-60">No add-ons yet.</p>
        ) : (
          <ul className="mb-4 space-y-2">
            {adds.map((a) => (
              <li key={a.id} className="rounded-xl border border-[#C9A8B8]/60 bg-white p-4">
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <span className={a.active ? "" : "opacity-50"}>{a.name}</span>
                      <Chip on={a.active} />
                    </span>
                    <span className="text-sm">{rupees(a.pricePaise)} · +{a.durationMin} min</span>
                  </summary>
                  <div className="mt-4">
                    <AddOnForm a={a} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
        <div className="rounded-2xl bg-[#BFA2DC]/20 p-5">
          <h3 className="mb-3 font-serif text-lg">Add an add-on</h3>
          <AddOnForm />
        </div>
      </section>
    </div>
  );
}
