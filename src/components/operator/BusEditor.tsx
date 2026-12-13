import { useAuth } from "@/auth/AuthContext";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Plus, Trash2, Upload, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { catalogQuery } from "@/lib/marketplace";
import { busService } from "@/services/api/busService";
import { Button } from "@/components/ui/button";
import { AvailabilityCalendar } from "@/components/buses/AvailabilityCalendar";
import { AmenityIcon } from "@/components/common/AmenityIcon";
import { BUS_CATEGORIES, IMAGE_CATEGORIES, AVAILABILITY_META, categoryLabel } from "@/constants";
import { formatINR, tempId } from "@/utils/format";
import type { Bus, BusFormValues, BusCategory, AvailabilityStatus, NewImageUpload } from "@/types";
const steps = [
  "Basic information",
  "Photographs",
  "Amenities",
  "Packages",
  "Availability",
  "Review & publish",
];
export function initialBusForm(bus?: Bus | undefined): BusFormValues {
  return {
    name: bus?.name ?? "",
    category: bus?.category ?? "luxury_coach",
    description: bus?.description ?? "",
    capacity: bus?.capacity ?? 49,
    seating_configuration: bus?.seating_configuration ?? "2+2 pushback",
    district: bus?.district ?? "Ernakulam",
    locality: bus?.locality ?? "Kochi",
    starting_price: bus?.starting_price ?? 14500,
    registration_display: bus?.registration_display ?? "",
    images:
      bus?.images.map((i) => ({ id: i.id, category: i.category, preview_url: i.image_url })) ?? [],
    amenity_ids: bus?.amenities.filter((a) => !a.is_custom).map((a) => a.id) ?? [],
    custom_amenities: bus?.amenities.filter((a) => a.is_custom) ?? [],
    packages: bus?.packages.map(({ bus_id, ...p }) => p) ?? [],
    availability: bus?.availability.map((a) => ({ date: a.date, status: a.status })) ?? [],
  };
}
export function BusEditor({ bus }: { bus?: Bus | undefined }) {
  const { data } = useSuspenseQuery(catalogQuery);
  const { user } = useAuth();
  const [v, setV] = useState(() => initialBusForm(bus));
  const [step, setStep] = useState(0);
  const [custom, setCustom] = useState("");
  const [dates, setDates] = useState<string[]>([]);
  const [status, setStatus] = useState<AvailabilityStatus>("available");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const nav = useNavigate();
  const query = useQueryClient();
  const [blobUrls] = useState(() => new Set<string>()); // Blob URLs must survive this editor because published mock listings reference them.
  function patch(p: Partial<BusFormValues>) {
    setV((prev) => ({ ...prev, ...p }));
  }
  async function publish() {
    if (!v.images.some((i) => i.category === "exterior")) {
      setError("Add at least one exterior photo.");
      setStep(1);
      return;
    }
    if (!user || user.role !== "operator") return;
    setBusy(true);
    setError("");
    try {
      if (bus) await busService.update(bus.id, v);
      else await busService.create(user.operator_id, v);
      await query.invalidateQueries();
      toast.success(bus ? "Bus listing updated" : "Bus listing published");
      void nav({ to: "/operator/buses" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish listing.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" aria-label="Back to fleet">
          <Link to="/operator/buses">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-3xl">{bus ? "Edit your bus" : "Add a new bus"}</h1>
      </div>
      <ol className="my-7 grid grid-cols-3 gap-2 md:grid-cols-6">
        {steps.map((s, i) => (
          <li key={s}>
            <Button
              variant={step === i ? "default" : "secondary"}
              className="h-auto w-full flex-col gap-1 whitespace-normal px-2 py-3 text-[10px]"
              onClick={() => {
                if (i <= step) setStep(i);
              }}
              disabled={i > step}
            >
              <span className="text-xs">
                {i < step ? <Check className="size-4" /> : String(i + 1).padStart(2, "0")}
              </span>
              {s}
            </Button>
          </li>
        ))}
      </ol>
      <form
        className="rounded-lg border bg-card p-5 md:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          if (step === 1 && !v.images.some((i) => i.category === "exterior")) {
            setError("Add at least one exterior photo.");
            return;
          }
          if (step < 5) setStep(step + 1);
          else void publish();
        }}
      >
        <p className="section-label">Step {step + 1} of 6</p>
        <h2 className="mb-7 mt-2 text-2xl">{steps[step]}</h2>
        {step === 0 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="field">
              Bus name
              <input required value={v.name} onChange={(e) => patch({ name: e.target.value })} />
            </label>
            <label className="field">
              Category
              <select
                value={v.category}
                onChange={(e) => patch({ category: e.target.value as BusCategory })}
              >
                {BUS_CATEGORIES.map((c) => (
                  <option value={c.value} key={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field sm:col-span-2">
              Description
              <textarea
                required
                rows={3}
                value={v.description}
                onChange={(e) => patch({ description: e.target.value })}
              />
            </label>
            <label className="field">
              Passenger capacity
              <input
                required
                type="number"
                min="1"
                max="100"
                value={v.capacity}
                onChange={(e) => patch({ capacity: Number(e.target.value) })}
              />
            </label>
            <label className="field">
              Seating configuration
              <input
                required
                value={v.seating_configuration}
                onChange={(e) => patch({ seating_configuration: e.target.value })}
              />
            </label>
            <label className="field">
              Operating district
              <select
                value={v.district}
                onChange={(e) => {
                  const locality =
                    data.locations.find(
                      (l) => l.district === e.target.value && l.type !== "district",
                    )?.name ?? "";
                  patch({ district: e.target.value, locality });
                }}
              >
                {data.locations
                  .filter((l) => l.type === "district")
                  .map((l) => (
                    <option key={l.id}>{l.name}</option>
                  ))}
              </select>
            </label>
            <label className="field">
              Operating locality
              <select
                required
                value={v.locality}
                onChange={(e) => patch({ locality: e.target.value })}
              >
                {data.locations
                  .filter((l) => l.type !== "district" && l.district === v.district)
                  .map((l) => (
                    <option key={l.id}>{l.name}</option>
                  ))}
              </select>
            </label>
            <label className="field">
              Starting rental price (₹ / day)
              <input
                required
                type="number"
                min="1"
                value={v.starting_price}
                onChange={(e) => patch({ starting_price: Number(e.target.value) })}
              />
            </label>
            <label className="field">
              Registration display identifier
              <input
                value={v.registration_display}
                onChange={(e) => patch({ registration_display: e.target.value })}
              />
            </label>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-7">
            {IMAGE_CATEGORIES.map((c) => (
              <section key={c.value}>
                <div className="mb-4 flex justify-between">
                  <h3 className="font-sans text-sm font-bold">
                    {c.label} photographs{c.value === "exterior" ? " *" : ""}
                  </h3>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-primary">
                    <Upload className="size-4" />
                    Upload photos
                    <input
                      aria-label={`Upload ${c.label} photos`}
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={(e) => {
                        const images: NewImageUpload[] = Array.from(e.target.files ?? [])
                          .filter((f) => f.type.startsWith("image/"))
                          .map((file) => {
                            const url = URL.createObjectURL(file);
                            blobUrls.add(url);
                            return { id: tempId("img"), category: c.value, preview_url: url, file };
                          });
                        patch({ images: [...v.images, ...images] });
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {v.images
                    .filter((i) => i.category === c.value)
                    .map((i) => (
                      <div
                        key={i.id}
                        className="relative aspect-[1.4] overflow-hidden rounded bg-muted"
                      >
                        <img
                          src={i.preview_url}
                          alt={`${c.label} preview`}
                          className="h-full w-full object-cover"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon"
                          aria-label="Remove photo"
                          className="absolute right-1 top-1 size-7"
                          onClick={() => patch({ images: v.images.filter((x) => x.id !== i.id) })}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    ))}
                </div>
              </section>
            ))}
            <p className="text-xs text-muted-foreground">
              Image files remain in this preview session and are ready to upload with your listing.
            </p>
          </div>
        )}
        {step === 2 && (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {data.amenities.map((a) => (
                <label key={a.id} className="flex items-center gap-3 rounded border p-3 text-xs">
                  <input
                    type="checkbox"
                    checked={v.amenity_ids.includes(a.id)}
                    onChange={(e) =>
                      patch({
                        amenity_ids: e.target.checked
                          ? [...v.amenity_ids, a.id]
                          : v.amenity_ids.filter((id) => id !== a.id),
                      })
                    }
                  />
                  <AmenityIcon name={a.icon} />
                  {a.name}
                </label>
              ))}
            </div>
            <div className="mt-7 flex gap-2">
              <input
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="Custom amenity"
                aria-label="Custom amenity"
                className="min-w-0 flex-1 rounded border p-2 text-sm"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!custom.trim()) return;
                  patch({
                    custom_amenities: [
                      ...v.custom_amenities,
                      {
                        id: tempId("am"),
                        name: custom.trim(),
                        icon: "sparkles",
                        description: custom.trim(),
                        is_custom: true,
                      },
                    ],
                  });
                  setCustom("");
                }}
              >
                <Plus />
                Add
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {v.custom_amenities.map((a) => (
                <Button
                  type="button"
                  key={a.id}
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    patch({ custom_amenities: v.custom_amenities.filter((x) => x.id !== a.id) })
                  }
                >
                  {a.name}
                  <Trash2 />
                </Button>
              ))}
            </div>
          </>
        )}
        {step === 3 && (
          <div className="space-y-6">
            {v.packages.map((p, index) => {
              const update = (changes: Partial<typeof p>) =>
                patch({
                  packages: v.packages.map((x, i) => (i === index ? { ...x, ...changes } : x)),
                });
              return (
                <section key={p.id} className="border-b pb-6">
                  <div className="mb-4 flex justify-between">
                    <h3 className="font-sans text-sm font-bold">Package {index + 1}</h3>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove package"
                      onClick={() => patch({ packages: v.packages.filter((x) => x.id !== p.id) })}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="field">
                      Package name
                      <input
                        required
                        value={p.name}
                        onChange={(e) => update({ name: e.target.value })}
                      />
                    </label>
                    <label className="field">
                      Price (₹)
                      <input
                        type="number"
                        required
                        min="1"
                        value={p.price}
                        onChange={(e) => update({ price: Number(e.target.value) })}
                      />
                    </label>
                    <label className="field">
                      Duration
                      <input
                        required
                        value={p.duration}
                        onChange={(e) => update({ duration: e.target.value })}
                      />
                    </label>
                    <label className="field">
                      Number of days
                      <input
                        required
                        type="number"
                        min="1"
                        value={p.duration_days}
                        onChange={(e) => update({ duration_days: Number(e.target.value) })}
                      />
                    </label>
                    <label className="field sm:col-span-2">
                      Description
                      <textarea
                        required
                        value={p.description}
                        onChange={(e) => update({ description: e.target.value })}
                      />
                    </label>
                    <label className="field">
                      Included services (one per line)
                      <textarea
                        value={p.included_services.join("\n")}
                        onChange={(e) => update({ included_services: e.target.value.split("\n") })}
                      />
                    </label>
                    <label className="field">
                      Additional conditions (one per line)
                      <textarea
                        value={p.additional_conditions.join("\n")}
                        onChange={(e) =>
                          update({ additional_conditions: e.target.value.split("\n") })
                        }
                      />
                    </label>
                  </div>
                </section>
              );
            })}
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                patch({
                  packages: [
                    ...v.packages,
                    {
                      id: tempId("pk"),
                      name: "",
                      description: "",
                      duration: "1 day",
                      duration_days: 1,
                      price: v.starting_price,
                      included_services: [],
                      additional_conditions: [],
                    },
                  ],
                })
              }
            >
              <Plus />
              Add rental package
            </Button>
          </div>
        )}
        {step === 4 && (
          <div className="grid gap-7 md:grid-cols-2">
            <AvailabilityCalendar
              records={v.availability.map((a) => ({ ...a, id: a.date, bus_id: bus?.id ?? "new" }))}
              selected={dates}
              editable
              onSelect={(d) =>
                setDates((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]))
              }
            />
            <div>
              <p className="mb-4 text-sm">{dates.length} dates selected</p>
              <label className="field">
                Set date status
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as AvailabilityStatus)}
                >
                  {Object.entries(AVAILABILITY_META).map(([key, m]) => (
                    <option key={key} value={key}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                type="button"
                className="mt-4"
                disabled={!dates.length}
                onClick={() => {
                  patch({
                    availability: [
                      ...v.availability.filter((a) => !dates.includes(a.date)),
                      ...dates.map((date) => ({ date, status })),
                    ],
                  });
                  setDates([]);
                }}
              >
                Apply to selected dates
              </Button>
            </div>
          </div>
        )}
        {step === 5 && (
          <div>
            <div className="grid gap-6 sm:grid-cols-[200px_1fr]">
              <img
                src={v.images[0]?.preview_url}
                alt={v.name}
                className="aspect-[1.4] w-full rounded object-cover"
              />
              <div>
                <h3 className="text-2xl">{v.name}</h3>
                <p className="mt-2 text-xs text-muted-foreground">
                  {categoryLabel(v.category)} · {v.capacity} seats · {v.seating_configuration}
                </p>
                <p className="mt-2 text-sm">
                  {v.locality}, {v.district} · {formatINR(v.starting_price)} / day
                </p>
                <p className="mt-4 text-sm leading-6 text-muted-foreground">{v.description}</p>
              </div>
            </div>
            <dl className="mt-7 grid grid-cols-2 gap-4 border-t pt-5 text-sm">
              <div>
                <dt className="text-muted-foreground">Photos</dt>
                <dd>{v.images.length}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Amenities</dt>
                <dd>{v.amenity_ids.length + v.custom_amenities.length}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Packages</dt>
                <dd>{v.packages.length}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Date entries</dt>
                <dd>{v.availability.length}</dd>
              </div>
            </dl>
            <p className="mt-5 text-xs text-muted-foreground">
              Publishing makes this listing visible in the marketplace preview. Unsaved changes are
              lost when you leave.
            </p>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-5 text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="mt-8 flex justify-between border-t pt-6">
          <Button
            type="button"
            variant="outline"
            disabled={step === 0 || busy}
            onClick={() => setStep(step - 1)}
          >
            <ArrowLeft />
            Back
          </Button>
          <Button disabled={busy} type="submit">
            {busy
              ? "Saving…"
              : step === 5
                ? bus
                  ? "Save listing"
                  : "Publish listing"
                : "Continue"}
            {step < 5 && <ArrowRight />}
          </Button>
        </div>
      </form>
    </>
  );
}
