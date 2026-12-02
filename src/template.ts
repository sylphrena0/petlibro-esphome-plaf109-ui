import temperatureIcon from "@material-symbols/svg-400/outlined/ac_unit.svg";
import coolingIcon from "@material-symbols/svg-400/outlined/air.svg";
import ledModeIcon from "@material-symbols/svg-400/outlined/backlight_high.svg";
import batteryChargingIcon from "@material-symbols/svg-400/outlined/battery_charging_full.svg";
import batteryIcon from "@material-symbols/svg-400/outlined/battery_full.svg";
import feedingTimeIcon from "@material-symbols/svg-400/outlined/cookie.svg";
import lidIcon from "@material-symbols/svg-400/outlined/earbud_case.svg";
import errorIcon from "@material-symbols/svg-400/outlined/error.svg";
import mealOverlapIcon from "@material-symbols/svg-400/outlined/event_busy.svg";
import helpIcon from "@material-symbols/svg-400/outlined/help.svg";
import longTimeoutIcon from "@material-symbols/svg-400/outlined/hourglass_bottom.svg";
import infoIcon from "@material-symbols/svg-400/outlined/info.svg";
import targetIcon from "@material-symbols/svg-400/outlined/nest_farsight_cool.svg";
import chimeIntervalIcon from "@material-symbols/svg-400/outlined/notification_settings.svg";
import chimeIcon from "@material-symbols/svg-400/outlined/notifications.svg";
import powerOffIcon from "@material-symbols/svg-400/outlined/power_off.svg";
import arrivalTimeoutIcon from "@material-symbols/svg-400/outlined/timelapse.svg";
import { html, noChange, type TemplateResult } from "lit";
import { live } from "lit/directives/live.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import plateSvg from "../assets/plate.svg";
import type { PlaRemote } from "./app";
import { ENTITIES, type Entity } from "./entities";

type PerMeal<T, Meals = typeof ENTITIES.feedTimes> = { readonly [K in keyof Meals]: T };
const MEAL_CHIPS: PerMeal<string> = ["bg-meal-1", "bg-meal-2", "bg-meal-3"];
const MEAL_COLORS: PerMeal<string> = ["var(--color-meal-1)", "var(--color-meal-2)", "var(--color-meal-3)"];

const NEXT_MEAL_COLOR = "#D6B798"; // the original plate highlight, kept for Next Feeding

function plate(colorOf: (i: number) => string | null): TemplateResult {
  const vars = ENTITIES.feedTimes.map((_, i) => {
    const color = colorOf(i);
    return color ? `--plate-fill-${i + 1}:${color};--plate-digit-${i + 1}:#fff;` : "";
  }).join("");
  return html`<div class="w-23 h-24.5 shrink-0 [&>svg]:h-full [&>svg]:w-full" style=${vars} aria-hidden="true">
    ${unsafeHTML(plateSvg)}
  </div>`;
}
function msIcon(raw: string, sizeAndColor = "w-4.5 h-4.5 text-text-muted"): TemplateResult {
  return html`<span class="inline-block shrink-0 [&>svg]:h-full [&>svg]:w-full [&>svg]:fill-current ${sizeAndColor}"
    >${unsafeHTML(raw)}</span
  >`;
}

const BANNER_TONES = {
  danger: { box: "bg-danger-soft", badge: "bg-danger/15 text-danger", title: "text-danger" },
  warn: { box: "bg-accent-soft", badge: "bg-accent/20 text-accent-dark", title: "text-accent-dark" },
} as const;

function banner(
  hidden: boolean,
  tone: keyof typeof BANNER_TONES,
  icon: string,
  title: string,
  detail: string,
  action?: { label: string; onClick: () => void },
): TemplateResult {
  const t = BANNER_TONES[tone];
  return html`<div class="flex items-center gap-3 rounded-lg max-narrow:rounded-none px-3.5 max-narrow:px-4.5 py-2 mb-3.5 ${t.box}" ?hidden=${hidden}>
    <span class="w-9 h-9 shrink-0 rounded-full flex items-center justify-center ${t.badge}">${msIcon(icon, "w-5 h-5")}</span>
    <div class="flex flex-col gap-0.5 min-w-0 flex-1">
      <div class="text-[14px] font-bold ${t.title}">${title}</div>
      <div class="text-xs text-banner-detail">${detail}</div>
    </div>
    ${action
      ? html`<button
          class="flex-none h-8 px-3 rounded-full border-0 ${t.badge} text-[13px] font-bold cursor-pointer active:scale-90"
          aria-label="${action.label}: ${title}"
          @click=${action.onClick}
        >
          ${action.label}
        </button>`
      : null}
  </div>`;
}

function settingRow(remote: PlaRemote, icon: string, label: string, help: string, control: TemplateResult): TemplateResult {
  return html`<div class="row flex-col items-stretch">
    <div class="flex items-center justify-between gap-2">
      <div class="row-label min-w-0"><span class="badge">${msIcon(icon)}</span>${label}</div>
      ${control}
    </div>
    <p class="m-0 mt-2 text-xs leading-snug text-text-muted" ?hidden=${!remote.showSettingsHelp}>${help}</p>
  </div>`;
}

function switchToggle(label: string, checked: boolean, onChange: (e: Event) => void): TemplateResult {
  return html`
    <label class="relative w-11 h-6.5 shrink-0 inline-block">
      <input
        type="checkbox"
        role="switch"
        aria-label=${label}
        class="peer absolute inset-0 opacity-0 w-full h-full m-0 z-10 cursor-pointer"
        .checked=${checked}
        @change=${onChange}
      />
      <span
        class="absolute inset-0 bg-switch-track-off rounded-full transition-colors duration-150 peer-checked:bg-accent"
      ></span>
      <span
        class="absolute top-0.75 left-0.75 w-5 h-5 bg-white rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.25)] transition-transform duration-150 peer-checked:translate-x-4.5"
      ></span>
    </label>
  `;
}

interface NumberStepperOptions {
  zeroText?: string; // shown instead of 0, for numbers where 0 means "disabled"
  editable?: boolean; // lets the value be typed in directly, not just stepped
  label?: string; // accessible name for the typed input, defaults to the entity name
}

function numberStepper(remote: PlaRemote, entity: Entity, unit: string, { zeroText, editable = false, label }: NumberStepperOptions = {}): TemplateResult {
  const stepBtn = "w-7.5 h-7.5 rounded-full border-0 bg-tray text-accent-dark text-base font-extrabold cursor-pointer active:scale-90";
  const text = remote.numText(entity, unit, zeroText);
  // leave the input alone while typing so a state event doesn't overwrite it
  const inputValue = remote.isEditing(entity) ? noChange : live(text);
  const value = editable
    ? html`<input
        type="text"
        inputmode="decimal"
        enterkeyhint="done"
        autocomplete="off"
        aria-label=${label ?? entity.name}
        class="w-24 rounded-sm border-0 bg-black/20 px-1 py-1 text-center text-[15px] font-extrabold text-inherit font-[inherit] cursor-text outline-none focus:bg-tray focus:ring-2 focus:ring-accent"
        .value=${inputValue}
        @focus=${(e: Event) => remote.onNumberFocus(e, entity)}
        @keydown=${(e: KeyboardEvent) => remote.onEditKeydown(e)}
        @change=${(e: Event) => remote.onNumberChange(e, entity, unit, zeroText)}
        @blur=${() => remote.onEditBlur()}
      />`
    : html`<span class="min-w-11 text-center font-extrabold text-[15px]">${text}</span>`;
  return html`
    <div class="flex items-center gap-2.5">
      <button class="${stepBtn}" aria-label="Decrease ${label ?? entity.name}" @click=${() => remote.stepNumberEntity(entity, -1)}>−</button>
      ${value}
      <button class="${stepBtn}" aria-label="Increase ${label ?? entity.name}" @click=${() => remote.stepNumberEntity(entity, 1)}>+</button>
    </div>
  `;
}

export function renderTemplate(remote: PlaRemote): TemplateResult {
  const nextMeal = remote.nextMeal;
  return html`
    <header class="flex items-center justify-between pt-[calc(16px+env(safe-area-inset-top))] px-1 max-narrow:px-4.5 pb-3">
      <div>
        <h1 class="text-[19px] max-[385px]:text-base font-bold m-0 tracking-[0.2px]">${remote.deviceTitle}</h1>
        <div class="text-xs text-text-muted mt-0.5 flex items-center gap-1">
          <span class="w-2 h-2 rounded-full shrink-0 ${remote.connected ? "bg-ok" : "bg-danger"}"></span>
          <span>${remote.connLabel}</span>
        </div>
      </div>
      <div class="flex items-center gap-0.5 bg-card rounded-full px-2 py-1.5 shadow text-xs font-semibold text-text">
        ${msIcon(
    remote.isOn(ENTITIES.acPower) ? batteryChargingIcon : batteryIcon,
    `w-3.5 h-3.5 ${remote.batteryLow ? "text-danger" : "text-text-muted"}`,
  )}
        <span class="leading-none">${remote.batteryPctText}</span>
      </div>
    </header>

    <main>
    ${banner(
      remote.missedMealReason === null,
      "danger",
      errorIcon,
      "Pet missed a meal",
      remote.missedMealReason ?? "Today's meals may be offset unless fed manually.",
      { label: "Clear", onClick: () => remote.pressButton(ENTITIES.clearMissedMeal) },
    )}
    ${banner(!remote.onBattery, "warn", powerOffIcon, "Running on battery", "Cooling is paused until AC power returns.")}
    ${banner(
      remote.mealOverlapError === null,
      "danger",
      mealOverlapIcon,
      "Scheduled meals overlap",
      remote.mealOverlapError ?? "",
    )}
    ${banner(
      remote.mealOverlapWarning === null,
      "warn",
      mealOverlapIcon,
      "Meals may overlap",
      remote.mealOverlapWarning ?? "",
    )}
    ${banner(
      !remote.longArrivalTimeout,
      "warn",
      longTimeoutIcon,
      "Long arrival timeout",
      "Food may sit out for hours if your pet doesn't come.",
    )}

    <div class="sr-only" role="status">${remote.toast?.info ? remote.toast.text : ""}</div>
    <div class="sr-only" role="alert">${remote.toast && !remote.toast.info ? remote.toast.text : ""}</div>
    <div
      class="fixed inset-x-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-50 mx-auto max-w-md flex items-center gap-3 ${remote.toast?.info
        ? "bg-accent-soft text-accent-dark"
        : "bg-danger-soft text-danger"} rounded-md px-3.5 py-2.5 text-[13px] font-semibold shadow transition-[opacity,translate] duration-200 starting:opacity-0 starting:translate-y-2"
      aria-hidden="true"
      ?hidden=${!remote.toast}
    >
      ${msIcon(remote.toast?.info ? infoIcon : errorIcon, "w-5 h-5")}
      <span>${remote.toast?.text}</span>
    </div>

    <div class="card">
      <div class="card-title">
        <h2>Next Feeding</h2>
        <div class="flex gap-2">
          <button
            class="flex-none h-8 px-3 gap-1.5 rounded-full border-0 bg-accent-soft text-accent-dark text-[13px] font-bold flex items-center justify-center cursor-pointer active:scale-90"
            title="Toggle lid"
            @click=${() => remote.pressButton(ENTITIES.doorToggle)}
          >
            ${msIcon(lidIcon, "w-4.5 h-4.5")}
            Lid
          </button>
          <button
            class="flex-none w-8 h-8 rounded-full border-0 bg-accent-soft text-accent-dark flex items-center justify-center cursor-pointer active:scale-90"
            aria-label="Play chime"
            title="Play chime"
            @click=${() => remote.pressButton(ENTITIES.chime)}
          >
            ${msIcon(chimeIcon, "w-4.5 h-4.5")}
          </button>
        </div>
      </div>
      <div class="flex items-center gap-4.5">
        ${plate((i) => (i === nextMeal.index ? NEXT_MEAL_COLOR : null))}
        <div class="flex-1 min-w-0">
          <div class="stat-label">Next slot</div>
          <div class="text-[28px] font-extrabold leading-tight">${nextMeal.timeText}</div>
          <div class="text-xs text-text-muted" ?hidden=${!nextMeal.label}>${nextMeal.label}</div>
        </div>
      </div>
      <div class="flex gap-2.5 mt-4">
        <button class="btn bg-accent text-accent-ink" @click=${() => remote.pressButton(ENTITIES.feedNow)}>
          ${msIcon(chimeIcon, "w-4.5 h-4.5")}
          Feed Now
        </button>
        <button class="btn" @click=${() => remote.pressButton(ENTITIES.rotatePlate)}>Rotate Plate</button>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <h2>Feeding Schedule</h2>
        ${switchToggle("Feeding Schedule", remote.isOn(ENTITIES.schedule), (e) => remote.setSwitch(e, ENTITIES.schedule))}
      </div>
      <div class="flex items-center gap-4.5">
        ${plate((i) => MEAL_COLORS[i] ?? null)}
        <div class="@container flex flex-col gap-2 flex-1 min-w-0">
          ${ENTITIES.feedTimes.map(
            (meal, i) => html`
              <label class="flex items-center gap-2 rounded-full pl-1 pr-3 py-1 text-bg ${MEAL_CHIPS[i] ?? MEAL_CHIPS[0]}">
                <span
                  class="h-6 min-w-6 @min-[200px]:w-19 px-1.5 shrink-0 rounded-full bg-black/15 flex items-center justify-center text-xs font-extrabold"
                  ><span class="hidden @min-[200px]:inline">${meal.name}</span><span class="@min-[200px]:hidden">${i + 1}</span></span
                >
                <input
                  type="time"
                  aria-label=${meal.name}
                  class="time-input flex-1 min-w-0 border-0 bg-transparent p-0 text-sm font-bold text-inherit font-[inherit] disabled:opacity-40"
                  .value=${remote.isEditing(meal) ? noChange : live(remote.mealTimeValue(meal))}
                  @focus=${() => remote.onEditFocus(meal)}
                  @keydown=${(e: KeyboardEvent) => remote.onEditKeydown(e)}
                  @change=${(e: Event) => remote.onMealTimeChange(e, meal, i)}
                  @blur=${() => remote.onMealTimeBlur()}
                />
              </label>
            `,
          )}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <h2>Pet Presence</h2>
        <span class="text-xs font-semibold ${remote.isOn(ENTITIES.presence) ? "text-ok" : "text-text-muted"}">${remote.presenceText}</span>
      </div>
      <div class="@container">
        <div class="flex flex-col @min-[380px]:flex-row @min-[380px]:items-center">
          <div class="flex items-center gap-4.5 flex-1 min-w-0">
            <div
              class="pet-body w-23 h-19 shrink-0 bg-current transition-colors duration-150 ${remote.isOn(ENTITIES.presence)
      ? "text-accent-dark"
      : "text-text-muted"}"
            ></div>
            <div class="flex-1 min-w-0">
              <div class="stat-label">Last visit</div>
              <div class="text-[28px] font-extrabold leading-tight">${remote.lastVisitDurationText}</div>
              <div class="text-xs text-text-muted" ?hidden=${!remote.lastVisitAtText}>at ${remote.lastVisitAtText}</div>
            </div>
          </div>
          <div
            class="flex items-stretch text-center mt-4 pt-3.5 border-t border-tray @min-[380px]:mt-0 @min-[380px]:pt-0 @min-[380px]:border-t-0 @min-[380px]:self-stretch @min-[380px]:py-2"
          >
            <div class="flex-1 flex flex-col justify-center @min-[380px]:flex-none @min-[380px]:px-3.5">
              <div class="stat-label">Visits</div>
              <div class="text-lg font-extrabold leading-tight mt-0.5">${remote.stateText(ENTITIES.visitCount)}</div>
            </div>
            <div class="w-px bg-tray"></div>
            <div class="flex-1 flex flex-col justify-center @min-[380px]:flex-none @min-[380px]:pl-3.5">
              <div class="stat-label">Total time</div>
              <div class="text-lg font-extrabold leading-tight mt-0.5">${remote.totalVisitText}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title"><h2>Chamber</h2></div>
      <div class="row">
        <div class="row-label">
          <span class="badge">${msIcon(temperatureIcon)}</span>
          Temperature
        </div>
        <span class="text-text text-lg font-extrabold">${remote.stateText(ENTITIES.chamberTemp, "-- °F")}</span>
      </div>
      <div class="row">
        <div class="row-label"><span class="badge">${msIcon(coolingIcon)}</span>Cooling</div>
        ${switchToggle("Cooling", remote.isOn(ENTITIES.cooling), (e) => remote.setSwitch(e, ENTITIES.cooling))}
      </div>
      <div class="row">
        <div class="row-label"><span class="badge">${msIcon(targetIcon)}</span>Target</div>
        ${numberStepper(remote, ENTITIES.coolingTarget, "°", { editable: true, label: "Cooling Target" })}
      </div>
    </div>

    <div class="card">
      <div class="card-title">
        <h2>Configuration</h2>
        <button
          class="w-8 h-8 shrink-0 rounded-full border-0 flex items-center justify-center cursor-pointer active:scale-90 ${remote.showSettingsHelp
            ? "bg-accent-soft text-accent-dark"
            : "bg-transparent text-text-muted"}"
          aria-label="Help"
          aria-expanded=${String(remote.showSettingsHelp)}
          @click=${() => remote.toggleSettingsHelp()}
        >
          ${msIcon(helpIcon, "w-5 h-5")}
        </button>
      </div>
      ${settingRow(
        remote,
        arrivalTimeoutIcon,
        "Arrival Timeout",
        "How long to wait for your pet once a meal is served. If they don't show up, the lid will close, and the plate won't rotate.",
        numberStepper(remote, ENTITIES.arrivalTimeout, "minute", { editable: true, label: "Arrival Timeout" }),
      )}
      ${settingRow(
        remote,
        feedingTimeIcon,
        "Feeding Time",
        "Once your pet arrives, how long to keep the lid open.",
        numberStepper(remote, ENTITIES.minimumFeedingTime, "minute", { editable: true, label: "Feeding Time" }),
      )}
      ${settingRow(
        remote,
        chimeIntervalIcon,
        "Chime Interval",
        "While waiting for your pet, chime again every this many seconds until they arrive. Turn off to chime only once per meal.",
        numberStepper(remote, ENTITIES.chimeInterval, "second", { zeroText: "Off", editable: true, label: "Chime Interval" }),
      )}
      ${settingRow(
        remote,
        ledModeIcon,
        "Status LED",
        "Enable to show a steady white light while everything is fine. Warnings override this: red pulse for a missed meal, steady red while the feeding schedule is off, and pulsing white when Wi-Fi is down.",
        switchToggle("Status LED", remote.isOn(ENTITIES.statusLed), (e) => remote.setSwitch(e, ENTITIES.statusLed)),
      )}
    </div>
    </main>

    <footer class="text-center">
      <a
        class="text-xs text-text-muted underline underline-offset-2"
        href="https://github.com/esphome/esphome/releases"
        target="_blank"
        rel="noopener"
        >${remote.firmwareVersionText}</a
      >
    </footer>
  `;
}
