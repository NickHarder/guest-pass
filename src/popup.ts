/**
 * The toolbar popup: the main switch, a switch for this site, one line about this page with a
 * "Check this page" button for pages Guest Pass hasn't read (opened before it was installed, or
 * not https), and the switches for the three parts that change the page. What it says about the page comes from `report.ts`.
 */
import { type GuestPassMessage, type PageReport, reportLine } from "./report.ts";
import {
  isOnForSite,
  SETTINGS_KEY,
  type Settings,
  settingsFrom,
  siteOf,
  withSite,
} from "./settings.ts";

/** How long to wait for a page to be read after a change, before asking it again. */
const READ_WAIT_MILLISECONDS = 500;

/** Thrown when the popup's page lacks an element its script draws into. */
class PopupElementMissingError extends Error {
  override readonly name = "PopupElementMissingError";
}

/** Return the popup's element with this id, of the expected kind. */
function popupElement<ElementKind extends HTMLElement>(
  elementId: string,
  elementKind: new () => ElementKind,
): ElementKind {
  const element = document.getElementById(elementId);
  if (!(element instanceof elementKind)) {
    throw new PopupElementMissingError(`popup.html has no #${elementId}: rebuild the extension.`);
  }
  return element;
}

const mainSwitch = popupElement("main-switch", HTMLButtonElement);
const siteRow = popupElement("site-row", HTMLDivElement);
const siteLabel = popupElement("site-label", HTMLSpanElement);
const siteSwitch = popupElement("site-switch", HTMLButtonElement);
const pageLine = popupElement("page-line", HTMLParagraphElement);
const checkButton = popupElement("check", HTMLButtonElement);
const scopeSwitch = popupElement("scope-switch", HTMLButtonElement);
const tagsSwitch = popupElement("tags-switch", HTMLButtonElement);
const boxesSwitch = popupElement("boxes-switch", HTMLButtonElement);

/** The tab the popup was opened on; set before the first draw. */
let activeTab: chrome.tabs.Tab | undefined;

/** The host name of the tab, when it is a web page. */
function tabHostName(): string | null {
  try {
    const address = new URL(activeTab?.url ?? "");
    return address.protocol === "https:" || address.protocol === "http:" ? address.hostname : null;
  } catch {
    return null;
  }
}

/** Read the stored settings. */
async function readSettings(): Promise<Settings> {
  return settingsFrom((await chrome.storage.local.get(SETTINGS_KEY))[SETTINGS_KEY]);
}

/** Show a switch as on or off. */
function drawSwitch(control: HTMLButtonElement, isOn: boolean, isEnabled = true): void {
  control.setAttribute("aria-checked", isOn ? "true" : "false");
  control.textContent = isOn ? "On" : "Off";
  control.disabled = !isEnabled;
}

/** Ask the tab's content script what it did, or null when none is running there. */
async function askReport(): Promise<PageReport | null> {
  if (activeTab?.id === undefined) return null;
  try {
    const message: GuestPassMessage = { type: "guest-pass/get-report" };
    const answer = (await chrome.tabs.sendMessage(activeTab.id, message, {
      frameId: 0,
    })) as PageReport | undefined;
    return answer ?? null;
  } catch {
    return null;
  }
}

/** Draw the page line and the Check button. */
async function drawPage(settings: Settings): Promise<void> {
  const hostName = tabHostName();
  checkButton.hidden = true;
  if (!hostName) {
    pageLine.textContent = "Guest Pass works on web pages.";
    return;
  }
  if (!isOnForSite(settings, hostName)) {
    pageLine.textContent = settings.isOn ? "Off on this site." : "Guest Pass is off.";
    return;
  }
  const report = await askReport();
  if (report) {
    pageLine.textContent = reportLine(report);
    return;
  }
  pageLine.textContent =
    "This page wasn't read. Chrome may have opened it before Guest Pass started.";
  checkButton.hidden = false;
}

/** Read storage and the page, and draw the popup. */
async function draw(): Promise<void> {
  const settings = await readSettings();
  const hostName = tabHostName();
  drawSwitch(mainSwitch, settings.isOn);
  siteRow.hidden = hostName === null;
  if (hostName) {
    siteLabel.textContent = `On ${siteOf(hostName)}`;
    drawSwitch(siteSwitch, isOnForSite({ ...settings, isOn: true }, hostName), settings.isOn);
  }
  drawSwitch(scopeSwitch, settings.showSignInScope, settings.isOn);
  drawSwitch(tagsSwitch, settings.tagFields, settings.isOn);
  drawSwitch(boxesSwitch, settings.untickBoxes, settings.isOn);
  await drawPage(settings);
}

/** Save changed settings, then draw again once the page has read them. */
async function save(change: (settings: Settings) => Settings): Promise<void> {
  const next = change(await readSettings());
  await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  await draw();
  setTimeout(() => void draw(), READ_WAIT_MILLISECONDS);
}

/** Whether a switch is showing on. */
function isShownOn(control: HTMLButtonElement): boolean {
  return control.getAttribute("aria-checked") === "true";
}

mainSwitch.addEventListener("click", () => {
  void save((settings) => ({ ...settings, isOn: !isShownOn(mainSwitch) }));
});
siteSwitch.addEventListener("click", () => {
  const hostName = tabHostName();
  if (hostName) void save((settings) => withSite(settings, hostName, !isShownOn(siteSwitch)));
});
scopeSwitch.addEventListener("click", () => {
  void save((settings) => ({ ...settings, showSignInScope: !isShownOn(scopeSwitch) }));
});
tagsSwitch.addEventListener("click", () => {
  void save((settings) => ({ ...settings, tagFields: !isShownOn(tagsSwitch) }));
});
boxesSwitch.addEventListener("click", () => {
  void save((settings) => ({ ...settings, untickBoxes: !isShownOn(boxesSwitch) }));
});
checkButton.addEventListener("click", () => {
  void (async () => {
    if (activeTab?.id === undefined) return;
    checkButton.disabled = true;
    pageLine.textContent = "Reading this page…";
    try {
      await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        files: ["content-script.js"],
      });
      await new Promise((resolve) => setTimeout(resolve, READ_WAIT_MILLISECONDS));
      await draw();
    } catch {
      pageLine.textContent = "Chrome doesn't let extensions read this page.";
    } finally {
      checkButton.disabled = false;
    }
  })();
});

chrome.tabs
  .query({ active: true, currentWindow: true })
  .then(([tab]) => {
    activeTab = tab;
    return draw();
  })
  .catch((error: unknown) => {
    console.error("Guest Pass could not draw its popup:", error);
    pageLine.textContent = "Couldn't read Guest Pass's settings. Try reopening.";
  });
