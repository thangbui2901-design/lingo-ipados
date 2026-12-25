const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const PATCHED_WIDGETS_STORAGE_SWIFT = `import Foundation

public enum WidgetsStorage {
  public static var appGroupIdentifier: String? = resolveAppGroupIdentifier()
  static let defaults = UserDefaults(suiteName: appGroupIdentifier)

  /// Resolves the active App Group at runtime so both the main app and widget
  /// extension share the exact same container even after third-party re-signing
  /// (AltStore, SideStore, Sideloadly, ESign, KSign) rewrites group IDs.
  private static func resolveAppGroupIdentifier() -> String? {
    if let provisioned = extractProvisionedAppGroups() {
      for group in provisioned {
        if FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) != nil {
          return group
        }
      }
      if let first = provisioned.first {
        return first
      }
    }

    if let plistGroup = Bundle.main.object(forInfoDictionaryKey: "ExpoWidgetsAppGroupIdentifier") as? String,
       !plistGroup.isEmpty {
      return plistGroup
    }

    return nil
  }

  private static func extractProvisionedAppGroups() -> [String]? {
    guard let provisionURL = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
          let data = try? Data(contentsOf: provisionURL),
          let raw = String(data: data, encoding: .isoLatin1),
          let startRange = raw.range(of: "<?xml"),
          let endRange = raw.range(of: "</plist>") else {
      return nil
    }

    let xml = String(raw[startRange.lowerBound..<endRange.upperBound])
    guard let xmlData = xml.data(using: .utf8),
          let plist = try? PropertyListSerialization.propertyList(from: xmlData, format: nil) as? [String: Any],
          let entitlements = plist["Entitlements"] as? [String: Any],
          let groups = entitlements["com.apple.security.application-groups"] as? [String],
          !groups.isEmpty else {
      return nil
    }

    return groups
  }

  static func set(_ value: [String: Any], forKey key: String) {
    guard let defaults else { return }

    defaults.set(value, forKey: key)
  }

  static func set(_ value: [[String: Any]], forKey key: String) {
    guard let defaults else { return }

    defaults.set(value, forKey: key)
  }

  static func set(_ value: String, forKey key: String) {
    guard let defaults else { return }

    defaults.set(value, forKey: key)
  }

  static func set(_ value: Data, forKey key: String) {
    guard let defaults else { return }

    defaults.set(value, forKey: key)
  }

  public static func getDictionary(forKey key: String) -> [String: Any]? {
    guard let defaults else { return nil }

    return defaults.dictionary(forKey: key)
  }

  public static func getArray(forKey key: String) -> [Any]? {
    guard let defaults else { return nil }

    return defaults.array(forKey: key)
  }

  public static func getData(forKey key: String) -> Data? {
    guard let defaults else { return nil }

    return defaults.data(forKey: key)
  }

  public static func getString(forKey key: String) -> String? {
    guard let defaults else { return nil }

    return defaults.string(forKey: key)
  }

  static func removeObject(forKey key: String) {
    guard let defaults else { return }

    defaults.removeObject(forKey: key)
  }
}
`;

const UTILS_FALLBACK_TARGET = `  guard let timeline = WidgetsStorage.getArray(forKey: "__expo_widgets_\\(name)_timeline") else {
    return [WidgetsTimelineEntry(date: Date(), name: name, props: WidgetsLayoutRegistry.initialProps(for: name), entryIndex: nil)]
  }`;

const UTILS_FALLBACK_PATCHED = `  guard let timeline = WidgetsStorage.getArray(forKey: "__expo_widgets_\\(name)_timeline"), !timeline.isEmpty else {
    let baseProps = WidgetsLayoutRegistry.initialProps(for: name)
    if name == "WordOfTheDayWidget" {
      let now = Date()
      let hourStart = Calendar.current.dateInterval(of: .hour, for: now)?.start ?? now
      return (0..<24).map { offset in
        let entryDate = hourStart.addingTimeInterval(Double(offset) * 3600)
        return WidgetsTimelineEntry(date: entryDate, name: name, props: baseProps, entryIndex: offset)
      }
    }
    return [WidgetsTimelineEntry(date: Date(), name: name, props: baseProps, entryIndex: nil)]
  }`;

function withDynamicWidgetAppGroup(config) {
  return withDangerousMod(config, [
    'ios',
    async (modConfig) => {
      const expoWidgetsIos = path.join(
        modConfig.modRequest.projectRoot,
        'node_modules',
        'expo-widgets',
        'ios'
      );

      const storageFile = path.join(expoWidgetsIos, 'WidgetsStorage.swift');
      if (fs.existsSync(storageFile)) {
        fs.writeFileSync(storageFile, PATCHED_WIDGETS_STORAGE_SWIFT, 'utf8');
      }

      const utilsFile = path.join(expoWidgetsIos, 'Widgets', 'Utils.swift');
      if (fs.existsSync(utilsFile)) {
        const utilsContent = fs.readFileSync(utilsFile, 'utf8');
        if (
          !utilsContent.includes('Calendar.current.dateInterval(of: .hour') &&
          utilsContent.includes(UTILS_FALLBACK_TARGET)
        ) {
          fs.writeFileSync(
            utilsFile,
            utilsContent.replace(UTILS_FALLBACK_TARGET, UTILS_FALLBACK_PATCHED),
            'utf8'
          );
        }
      }

      return modConfig;
    },
  ]);
}

module.exports = withDynamicWidgetAppGroup;
