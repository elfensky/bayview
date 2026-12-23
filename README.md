# Bayview

**See each drive in its physical socket, inside TrueNAS SCALE.** When a drive fails, you know which tray to open.

![Full Storage page with an Antec P100 and a fault in tray 4](docs/images/storage.png)

The screenshots show Bayview with sample data in a simulated TrueNAS SCALE interface.

## Install

[![Install with Violentmonkey](docs/install.svg)](https://raw.githubusercontent.com/elfensky/bayview/main/truenas-enclosure-map.user.js)

1. Install [Violentmonkey](https://violentmonkey.github.io/get-it/). If Chrome or Edge asks, allow user scripts in the details of the extension.
2. Select the button. Your userscript manager opens its install page.
3. Reload your TrueNAS page. Open **Storage** or **Dashboard** and select **Set up hardware**.

| [<img src="docs/icons/violentmonkey.svg" width="72" alt="">](https://violentmonkey.github.io/get-it/)<br>[Violentmonkey](https://violentmonkey.github.io/get-it/) | <img src="docs/icons/tampermonkey.svg" width="40" alt=""><br>Tampermonkey | <img src="docs/icons/greasemonkey.svg" width="40" alt=""><br>Greasemonkey |
| :---: | :---: | :---: |
| ✅ Recommended, open source<br>2.19.1 or later | ☑️ Same button, same script<br>Proprietary | ❌ Not supported<br>The script installs, but does not start |

Do you change from Tampermonkey? [Move your layout first](docs/guide.md#move-from-tampermonkey).

## Set up your hardware

![The configurator on the Storage page with the PCIe card list open](docs/images/wizard.png)

Five steps, on a desktop or on a phone:

| 1. Case | 2. Motherboard | 3. Cards | 4. Drives | 5. Check |
| :---: | :---: | :---: | :---: | :---: |
| <img src="docs/images/wizard-1-case.png" width="160" alt="Search for the case"> | <img src="docs/images/wizard-2-motherboard.png" width="160" alt="See the sockets, slots and ports of the board"> | <img src="docs/images/wizard-3-cards.png" width="160" alt="Add a card to each PCIe slot"> | <img src="docs/images/wizard-4-drives.png" width="160" alt="Give each drive a place and a cable"> | <img src="docs/images/wizard-5-check.png" width="160" alt="Compare and save"> |

The library has 129 cases and complete systems, and 54 motherboards. Is your part not in the list? Use an unlisted part, or [draw it](docs/contributing.md#contribute-a-part).

## See your system

The Dashboard shows the drive that needs attention. Select a drive for details or open **Edit hardware** to change its position.

![Full Dashboard with a fault in tray 4, CPU model and usable memory](docs/images/dashboard.png)

On Storage, the front of a rack case sits below the top view. The drive list shows capacity and temperature. Select **SD** on the NanoKVM card for its virtual disk.

![Full Storage page with the Sliger CX4150a and its front panel](docs/images/storage-rack.png)

TrueNAS reports the CPU model and usable RAM. Select **Motherboard → Edit memory slots** to record individual modules. [See the memory slot controls](docs/images/memory.png).

| 🟢 | 🟠 | 🔴 | 🔵 | ⚪ |
| :---: | :---: | :---: | :---: | :---: |
| Online, no errors | TrueNAS has an alert | Failed, missing or with errors | Not in a pool | No current reading |

## Private by design

- 🔒 Bayview only reads from your NAS. It changes nothing there.
- 🏠 The script contacts no other server. Your layout and serials stay in your browser.
- 🔑 It asks for no password and does not use your session token.

## More

- 📖 [Use Bayview](docs/guide.md): colours, KVM cards, USB sticks, backup and reports
- 🧩 [Hardware library](docs/contributing.md): the parts, and how to add one
- 🌐 [Host the configurator](docs/hosting.md): the website version, and all network use

The drawings are approximate. Compare the serial on the label before you remove a drive.

[MIT + NO CLAUDE (MITNC-1.0)](LICENSE). This project is independent of TrueNAS and the hardware manufacturers. [Icon licences](docs/icons/LICENSES.txt).
