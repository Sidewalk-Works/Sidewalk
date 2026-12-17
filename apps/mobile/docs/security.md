# Mobile security notes

## Screen protection

`<Screen sensitive>` blocks capture on Android and covers the content while the
app is inactive, which hides the iOS app-switcher preview. No current screen
shows private data yet; set it on account and report screens as they are built.

## Rooted and jailbroken devices

Detection is advisory. It never blocks use; it shows a dismissible warning and
`allowBiometrics` is false. False positives happen on developer devices, some
custom ROMs and emulators: users can dismiss the warning, and support should not
treat it as evidence of wrongdoing.

## Audit allow-list

`audit-allowlist.txt` holds one advisory ID per line. Add an entry only with a
comment giving the reason and a review date.
