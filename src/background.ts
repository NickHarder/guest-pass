/**
 * The service worker. It opens the welcome page once, on install, and keeps the toolbar badge in
 * step with what the content script did on each tab: a small olive count of the changes, nothing
 * when there were none, and a grey icon on a site where Guest Pass is off.
 */
import { badgeText, type GuestPassMessage, isGuestPassMessage } from "./report.ts";

/** The badge's colour: Guest Pass's olive. */
const BADGE_COLOUR = "#4e5d12";

/** The icons, coloured and grey. */
const ICONS_ON = { 16: "icons/icon-16.png", 32: "icons/icon-32.png" } as const;
const ICONS_OFF = { 16: "icons/icon-off-16.png", 32: "icons/icon-off-32.png" } as const;

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    void chrome.tabs.create({ url: chrome.runtime.getURL("welcome.html") });
  }
});

chrome.runtime.onMessage.addListener((message: unknown, sender) => {
  if (sender.id !== chrome.runtime.id || !isGuestPassMessage(message)) return false;
  const tabId = sender.tab?.id;
  if (message.type === "guest-pass/ask-frames" && tabId !== undefined) {
    chrome.tabs.sendMessage(tabId, message).catch(() => undefined);
    return false;
  }
  if (message.type !== "guest-pass/report" || tabId === undefined) return false;
  if (sender.frameId) {
    // A frame's report goes to the page it is in, which answers for the whole tab.
    const passedOn: GuestPassMessage = {
      type: "guest-pass/frame-report",
      frameId: sender.frameId,
      report: message.report,
    };
    chrome.tabs.sendMessage(tabId, passedOn, { frameId: 0 }).catch(() => undefined);
    return false;
  }
  void chrome.action.setBadgeBackgroundColor({ tabId, color: BADGE_COLOUR });
  void chrome.action.setBadgeText({ tabId, text: badgeText(message.report) });
  void chrome.action.setIcon({ tabId, path: message.report.isOff ? ICONS_OFF : ICONS_ON });
  return false;
});
