---
title: "nheer Arch Repo"
tagline: "Signed prebuilt Arch Linux and Omarchy packages for my tools."
summary: >-
  A personal GPG-signed pacman repository hosted on GitHub Releases that builds,
  signs and updates my CLI tools and the Ardia browser automatically for Arch
  Linux and Omarchy x86_64.
category: infrastructure
status: active
visibility: public
repo: "niklas-heer/arch-repo"
homepage: "https://packages.nheer.io/"
started: 2026-12-05
stack: ["Arch Linux", "PKGBUILD", "GPG", "GitHub Actions"]
cover: "./arch-repo/cover.png"
coverAlt: "Banner for the [nheer] Arch repository showing an Arch Linux package cube with an orange signature shield and the subtitle Signed packages for Arch Linux and Omarchy"
highlights:
  - "Prebuilt x86_64 packages with no local compiling"
  - "Ed25519 GPG signatures required on packages and DB"
  - "Hourly GitHub Actions checks for upstream releases"
---

[Find a package](https://packages.nheer.io/#demo) to check its version and copy the install command for Arch or Omarchy. The explorer also covers my [Homebrew tap](https://github.com/niklas-heer/homebrew-tap).

On macOS, my command-line tools live in a Homebrew tap so a single command installs and upgrades them. When I started using Arch Linux and Omarchy daily, compiling the same tools from source on every release got old fast. I wanted the same low-friction updates through `pacman` and `omarchy update`.

`[nheer]` is a custom `pacman` repository served straight from GitHub Releases. Once you add the repository and import its signing key, installing any of my tools is `sudo pacman -S nheer/<package>` or `omarchy pkg add <package>`. The packages include [Zeile](/projects/zeile/), [Morrow](/projects/morrow/), [Yearwood](/projects/yearwood/) and a repackaged build of the Ardia browser.

Because `pacman` installs packages as root, verification is strict. One dedicated Ed25519 GPG key signs every package archive as well as the `nheer.db` and `nheer.files` databases, and the repository config enforces `SigLevel = Required DatabaseRequired`. The setup script checks the key fingerprint before importing it, backs up `/etc/pacman.conf`, and sets read permissions on the public keyring so non-root queries like `pacman -Si` work cleanly.

Maintenance is automated in GitHub Actions. An hourly workflow compares every `PKGBUILD` against upstream releases, verifies SHA-256 checksums, and opens a pull request when a new version lands. Merging that pull request builds every package inside a clean `archlinux:base-devel` container, signs the outputs, smoke-tests installation with `pacman`, and updates the `x86_64` release assets.

The repository currently builds for `x86_64` only, without ARM64 packages yet. The signatures guarantee a package came from this build pipeline and matches its pinned checksums, not that upstream software is bug-free.
