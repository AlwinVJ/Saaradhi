import { useEffect, useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { Plus, Trash2, ArrowLeft, ArrowRight, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { tripService } from "@/services/api/tripService";
import { TRIP_CATEGORIES } from "@/types/trips";
import type { Trip, TripFormValues, TripPhotoUpload } from "@/types/trips";
import type { Bus } from "@/types";
import { TripInformation } from "./TripInformation";
import { formatINR } from "@/utils/format";
import { categoryLabel } from "@/constants";
import { useAuth } from "@/auth/AuthContext";
const steps = [
  "Basic Information",
  "Itinerary",
  "Bus Selection",
  "Package Details",
  "Booking Configuration",
  "Preview & Publish",
];
const blank: TripFormValues = {
  title: "",
  category: "Pilgrimage",
  destination: "",
  starting_location: "",
  description: "",
  photos: [],
  departure_at: "",
  return_at: "",
  duration_days: 1,
  stops: [],
  itinerary: [],
  bus_id: "",
  package: {
    price_per_seat: 0,
    entire_bus_price: null,
    included: [],
    excluded: [],
    food: "",
    accommodation: "",
    additional: "",
  },
  booking_deadline: "",
  booking_open: true,
  cancellation_policy:
    "Free cancellation until the booking deadline. No customer cancellation after the deadline.",
  terms: "Carry valid ID and arrive 30 minutes before departure.",
};
function formFromTrip(t: Trip): TripFormValues {
  const {
    id: _id,
    operator_id: _operatorId,
    operator_name: _operatorName,
    operator_phone: _operatorPhone,
    bus,
    status: _status,
    cancellation_reason: _cancellationReason,
    featured: _featured,
    ...rest
  } = t;
  return { ...rest, bus_id: bus.id };
}
function localDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
const lines = (s: string) =>
  s
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
export function TripEditor({ buses, trip }: { buses: Bus[]; trip?: Trip | undefined }) {
  const [v, setV] = useState<TripFormValues>(trip ? formFromTrip(trip) : blank);
  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<TripPhotoUpload[]>(
    (trip?.photos ?? []).map((preview_url) => ({ preview_url })),
  );
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const q = useQueryClient();
  const auth = useAuth();
  const bus = buses.find((b) => b.id === v.bus_id);
  const objectUrls = useRef<string[]>([]);
  useEffect(
    () => () => {
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );
  const set = <K extends keyof TripFormValues>(k: K, value: TripFormValues[K]) =>
    setV((prev) => ({ ...prev, [k]: value }));
  const pack = <K extends keyof TripFormValues["package"]>(
    k: K,
    value: TripFormValues["package"][K],
  ) => setV((prev) => ({ ...prev, package: { ...prev.package, [k]: value } }));
  const mutation = useMutation({
    mutationFn: async (publish: boolean) => {
      const values = { ...v, photos: photos.map((p) => p.preview_url) };
      const t = trip
        ? await tripService.updateTrip(trip.id, values, photos)
        : await tripService.createTrip(values, photos, false);
      if (publish && t.status !== "confirmed") await tripService.publishTrip(t.id);
      return t;
    },
    onSuccess: async (t) => {
      await q.invalidateQueries({ queryKey: ["trips"] });
      await navigate({ to: "/operator/trips/$tripId", params: { tripId: t.id } });
    },
    onError: (e) => setError(e.message),
  });
  if (!buses.length)
    return (
      <div className="py-10">
        <h1 className="text-3xl">Add a bus first</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          A planned trip needs a registered bus from your fleet.
        </p>
        <Button asChild className="mt-5">
          <Link to="/operator/buses/new">
            <Plus />
            Add your first bus
          </Link>
        </Button>
      </div>
    );
  const preview: Trip | undefined = bus
    ? {
        ...v,
        photos: photos.map((p) => p.preview_url),
        id: trip?.id ?? "preview",
        operator_id: bus.operator_id,
        operator_name: auth.user?.role === "operator" ? auth.user.business_name : "",
        operator_phone: auth.user?.phone ?? "",
        bus,
        status: trip?.status ?? "draft",
        cancellation_reason: "",
        featured: false,
      }
    : undefined;
  return (
    <>
      <Link to="/operator/trips" className="flex items-center gap-2 text-xs text-muted-foreground">
        <ArrowLeft className="size-3" />
        Manage Trips
      </Link>
      <h1 className="mt-5 text-3xl">{trip ? "Edit trip" : "Create New Trip"}</h1>
      <ol className="my-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li
            key={s}
            className={`border-b-2 pb-3 text-xs ${i === step ? "border-primary font-bold text-primary" : "border-border text-muted-foreground"}`}
          >
            {i + 1}. {s}
          </li>
        ))}
      </ol>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          if (step < 5) {
            setStep(step + 1);
            window.scrollTo({ top: 0, behavior: "smooth" });
          } else mutation.mutate(false);
        }}
        className="space-y-6"
      >
        <h2 className="text-2xl">{steps[step]}</h2>
        {step === 0 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="field">
                Trip title
                <input required value={v.title} onChange={(e) => set("title", e.target.value)} />
              </label>
              <label className="field">
                Category
                <select
                  value={v.category}
                  onChange={(e) => {
                    const c = TRIP_CATEGORIES.find((c) => c === e.target.value);
                    if (c) set("category", c);
                  }}
                >
                  {TRIP_CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                Destination
                <input
                  required
                  value={v.destination}
                  onChange={(e) => set("destination", e.target.value)}
                />
              </label>
              <label className="field">
                Starting location
                <input
                  required
                  value={v.starting_location}
                  onChange={(e) => set("starting_location", e.target.value)}
                />
              </label>
            </div>
            <label className="field">
              Trip description
              <textarea
                required
                rows={4}
                value={v.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </label>
            <label className="field">
              Trip photographs
              <span className="flex items-center gap-2 text-muted-foreground">
                <Upload className="size-4" />
                JPG, PNG or WebP · Up to 8 photographs · 3 MB each
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  if (
                    files.some((f) => f.size > 3 * 1024 * 1024) ||
                    photos.length + files.length > 8
                  ) {
                    setError("Use up to 8 images, each smaller than 3 MB.");
                    return;
                  }
                  setPhotos((p) => [
                    ...p,
                    ...files.map((file) => {
                      const url = URL.createObjectURL(file);
                      objectUrls.current.push(url);
                      return { file, preview_url: url };
                    }),
                  ]);
                }}
              />
            </label>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {photos.map((p, i) => (
                <div key={p.preview_url}>
                  <img
                    src={p.preview_url}
                    alt={`Trip photograph ${i + 1}`}
                    className="aspect-[1.4] w-full rounded object-cover"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    aria-label={`Remove photograph ${i + 1}`}
                    onClick={() => setPhotos((prev) => prev.filter((_, j) => i !== j))}
                  >
                    <Trash2 />
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}
        {step === 1 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="field">
                Departure date and time
                <input
                  type="datetime-local"
                  required
                  value={localDate(v.departure_at)}
                  onChange={(e) =>
                    set(
                      "departure_at",
                      e.target.value ? new Date(e.target.value).toISOString() : "",
                    )
                  }
                />
              </label>
              <label className="field">
                Return date and time
                <input
                  type="datetime-local"
                  required
                  value={localDate(v.return_at)}
                  onChange={(e) =>
                    set("return_at", e.target.value ? new Date(e.target.value).toISOString() : "")
                  }
                />
              </label>
              <label className="field">
                Number of days
                <input
                  type="number"
                  min="1"
                  max="60"
                  required
                  value={v.duration_days}
                  onChange={(e) => set("duration_days", Number(e.target.value))}
                />
              </label>
            </div>
            <div className="space-y-3">
              <h3 className="font-sans text-sm font-bold">Intermediate stops</h3>
              {v.stops.map((s, i) => (
                <div key={i} className="flex gap-3">
                  <label className="field grow">
                    Stop {i + 1}
                    <input
                      required
                      value={s.name}
                      onChange={(e) =>
                        set(
                          "stops",
                          v.stops.map((x, j) => (j === i ? { name: e.target.value } : x)),
                        )
                      }
                    />
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="self-end"
                    aria-label={`Remove stop ${i + 1}`}
                    onClick={() =>
                      set(
                        "stops",
                        v.stops.filter((_, j) => j !== i),
                      )
                    }
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => set("stops", [...v.stops, { name: "" }])}
              >
                <Plus />
                Add stop
              </Button>
            </div>
            <div className="space-y-5">
              <h3 className="font-sans text-sm font-bold">Day-wise itinerary (optional)</h3>
              {v.itinerary.map((d, i) => (
                <div key={i} className="space-y-3 border-t pt-4">
                  <div className="flex justify-between">
                    <p className="text-sm font-bold">Day {i + 1}</p>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove day ${i + 1}`}
                      onClick={() =>
                        set(
                          "itinerary",
                          v.itinerary
                            .filter((_, j) => j !== i)
                            .map((x, j) => ({ ...x, day: j + 1 })),
                        )
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <label className="field">
                    Day {i + 1} title
                    <input
                      required
                      value={d.title}
                      onChange={(e) =>
                        set(
                          "itinerary",
                          v.itinerary.map((x, j) =>
                            j === i ? { ...x, title: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </label>
                  <label className="field">
                    Day {i + 1} activities (one per line)
                    <textarea
                      rows={3}
                      defaultValue={d.activities.join("\n")}
                      onBlur={(e) =>
                        set(
                          "itinerary",
                          v.itinerary.map((x, j) =>
                            j === i ? { ...x, activities: lines(e.target.value) } : x,
                          ),
                        )
                      }
                    />
                  </label>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  set("itinerary", [
                    ...v.itinerary,
                    { day: v.itinerary.length + 1, title: "", activities: [] },
                  ])
                }
              >
                <Plus />
                Add itinerary day
              </Button>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <label className="field">
              Select a registered bus
              <select required value={v.bus_id} onChange={(e) => set("bus_id", e.target.value)}>
                <option value="">Choose your bus</option>
                {buses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} · {b.capacity} seats
                  </option>
                ))}
              </select>
            </label>
            {bus && (
              <div className="grid gap-5 sm:grid-cols-[200px_1fr]">
                <img
                  src={bus.images[0]?.image_url ?? "/images/hero-bus.jpg"}
                  alt={bus.name}
                  className="aspect-[1.5] w-full rounded object-cover"
                />
                <div>
                  <h3 className="text-2xl">{bus.name}</h3>
                  <p className="mt-3 text-sm">
                    {categoryLabel(bus.category)} · {bus.capacity} seats
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">{bus.registration_display}</p>
                  <p className="mt-3 text-xs leading-6 text-muted-foreground">
                    {bus.amenities.map((a) => a.name).join(" · ")}
                  </p>
                </div>
              </div>
            )}
          </>
        )}
        {step === 3 && (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="field">
                Price per seat (₹)
                <input
                  type="number"
                  required
                  min="1"
                  value={v.package.price_per_seat || ""}
                  onChange={(e) => pack("price_per_seat", Number(e.target.value))}
                />
              </label>
              <label className="field">
                Entire-bus price (₹) — blank for quotation
                <input
                  type="number"
                  min="1"
                  value={v.package.entire_bus_price ?? ""}
                  onChange={(e) =>
                    pack("entire_bus_price", e.target.value ? Number(e.target.value) : null)
                  }
                />
              </label>
              {(["included", "excluded"] as const).map((k) => (
                <label key={k} className="field capitalize">
                  {k} services (one per line)
                  <textarea
                    rows={4}
                    defaultValue={v.package[k].join("\n")}
                    onBlur={(e) => pack(k, lines(e.target.value))}
                  />
                </label>
              ))}
            </div>
            <label className="field">
              Food arrangements
              <textarea value={v.package.food} onChange={(e) => pack("food", e.target.value)} />
            </label>
            <label className="field">
              Accommodation details
              <textarea
                value={v.package.accommodation}
                onChange={(e) => pack("accommodation", e.target.value)}
              />
            </label>
            <label className="field">
              Additional charges / information
              <textarea
                value={v.package.additional}
                onChange={(e) => pack("additional", e.target.value)}
              />
            </label>
          </>
        )}
        {step === 4 && (
          <>
            <label className="field">
              Booking deadline
              <input
                type="datetime-local"
                required
                value={localDate(v.booking_deadline)}
                onChange={(e) =>
                  set(
                    "booking_deadline",
                    e.target.value ? new Date(e.target.value).toISOString() : "",
                  )
                }
              />
            </label>
            <div className="border-y py-5">
              <p className="text-sm font-bold">Minimum occupancy: 80% (fixed)</p>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                Only confirmed reserved seats count.{" "}
                {bus
                  ? `${Math.ceil(bus.capacity * 0.8)} of ${bus.capacity} seats are required.`
                  : ""}{" "}
                Reaching the threshold enables operator confirmation; it does not confirm the trip
                automatically.
              </p>
            </div>
            <label className="flex items-center gap-3 text-sm">
              <Switch
                checked={v.booking_open}
                onCheckedChange={(value) => set("booking_open", value)}
              />
              Accept new booking requests
            </label>
            <label className="field">
              Cancellation policy
              <textarea
                required
                rows={3}
                value={v.cancellation_policy}
                onChange={(e) => set("cancellation_policy", e.target.value)}
              />
            </label>
            <label className="field">
              Terms and conditions
              <textarea
                required
                rows={3}
                value={v.terms}
                onChange={(e) => set("terms", e.target.value)}
              />
            </label>
          </>
        )}
        {step === 5 && preview && (
          <div>
            <h3 className="text-3xl">{v.title}</h3>
            {photos[0] && (
              <img
                src={photos[0].preview_url}
                alt={v.destination}
                className="my-6 aspect-[2] w-full rounded object-cover"
              />
            )}
            <p className="my-5 text-sm font-bold">
              {formatINR(v.package.price_per_seat)} per seat · {bus?.capacity} seats ·{" "}
              {v.booking_open ? "Bookings enabled" : "Bookings paused"}
            </p>
            <TripInformation trip={preview} />
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-between gap-3 border-t pt-5">
          <Button
            variant="outline"
            type="button"
            disabled={step === 0 || mutation.isPending}
            onClick={() => {
              setStep(step - 1);
              setError("");
            }}
          >
            <ArrowLeft />
            Back
          </Button>
          <div className="flex flex-wrap gap-3">
            {step === 5 ? (
              <>
                <Button variant="outline" type="submit" disabled={mutation.isPending}>
                  {trip ? "Save changes" : "Save as Draft"}
                </Button>
                {trip?.status !== "confirmed" && (
                  <Button
                    type="button"
                    disabled={mutation.isPending}
                    onClick={() => {
                      setError("");
                      if (!photos.length) {
                        setError("Add a trip photograph before publishing.");
                        return;
                      }
                      mutation.mutate(true);
                    }}
                  >
                    Publish Trip
                  </Button>
                )}
              </>
            ) : (
              <Button type="submit">
                Continue
                <ArrowRight />
              </Button>
            )}
          </div>
        </div>
      </form>
    </>
  );
}
