declare namespace chrome {
  namespace runtime {
    const id: string;
    const lastError: { message?: string } | undefined;
    function getManifest(): { version: string; name: string };
    function getURL(path: string): string;
    function sendMessage<T = unknown>(
      message: unknown,
      callback?: (response: T) => void,
    ): Promise<T>;
    namespace onMessage {
      function addListener(
        callback: (
          message: unknown,
          sender: { id?: string; tab?: chrome.tabs.Tab; url?: string },
          sendResponse: (response?: unknown) => void,
        ) => boolean | void,
      ): void;
    }
    namespace onInstalled {
      function addListener(callback: () => void): void;
    }
    namespace onStartup {
      function addListener(callback: () => void): void;
    }
  }

  namespace storage {
    interface StorageArea {
      get<T extends Record<string, unknown>>(
        keys?: string | string[] | T | null,
      ): Promise<T>;
      set(items: Record<string, unknown>): Promise<void>;
      remove(keys: string | string[]): Promise<void>;
    }
    const local: StorageArea;
    namespace onChanged {
      function addListener(
        callback: (
          changes: Record<string, { oldValue?: unknown; newValue?: unknown }>,
          areaName: string,
        ) => void,
      ): void;
      function removeListener(
        callback: (
          changes: Record<string, { oldValue?: unknown; newValue?: unknown }>,
          areaName: string,
        ) => void,
      ): void;
    }
  }

  namespace tabs {
    interface Tab {
      id?: number;
      url?: string;
      active?: boolean;
    }
    function create(createProperties: { url: string }): Promise<Tab>;
    function query(queryInfo: {
      url?: string | string[];
      active?: boolean;
      currentWindow?: boolean;
    }): Promise<Tab[]>;
    function sendMessage<T = unknown>(
      tabId: number,
      message: unknown,
    ): Promise<T>;
  }

  namespace i18n {
    function getUILanguage(): string;
  }

  namespace action {
    function setBadgeText(details: { text: string; tabId?: number }): Promise<void>;
    function setBadgeBackgroundColor(details: {
      color: string;
      tabId?: number;
    }): Promise<void>;
    function setBadgeTextColor(details: {
      color: string;
      tabId?: number;
    }): Promise<void>;
  }

  namespace alarms {
    interface Alarm {
      name: string;
      scheduledTime: number;
      periodInMinutes?: number;
    }
    function get(name?: string): Promise<Alarm | undefined>;
    interface AlarmCreateInfo {
      when?: number;
      delayInMinutes?: number;
      periodInMinutes?: number;
    }
    function create(name: string, alarmInfo: AlarmCreateInfo): Promise<void>;
    function clear(name?: string): Promise<boolean>;
    namespace onAlarm {
      function addListener(callback: (alarm: Alarm) => void): void;
    }
  }
}
