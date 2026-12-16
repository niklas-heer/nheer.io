---
title: "PHP7 Compatibility Checker"
tagline: "Three PHP 7 migration scanners wrapped in one Docker image."
summary: >-
  A 2018 Docker and Makefile toolkit that bundles PHPCompatibility, php7cc and
  PhpCodeFixer to scan PHP 5 projects before upgrading to PHP 7.
category: tools
status: archived
visibility: public
repo: "niklas-heer/php7-compatibility-checker"
homepage: "https://php7-check.nheer.io/"
started: 2018-08-07
stack: ["Docker", "Makefile", "PHP"]
cover: "./php7-compatibility-checker/cover.png"
coverAlt: "The PHP7 Compatibility Checker demo scanning a legacy PHP 5 file with highlighted errors, a scanner switcher and the equivalent make command."
highlights:
  - "Switch between four PHP 5 files and target PHP 7.0 to 7.2"
  - "Compare PHPCompatibility, php7cc and PhpCodeFixer output"
  - "Toggle the PHP 7 fix and copy the original make command"
---

When upgrading older PHP 5.3 to 5.6 codebases to PHP 7 in 2018, no single static analyzer caught every removed function or subtle behavior change. I bundled `wimg/php-compatibility`, `sstalle/php7cc` and `wapmorgan/PhpCodeFixer` into one Docker image with a small Makefile so you could mount any project directory and write timestamped reports into `results/`.

[Try the sample scanner](https://php7-check.nheer.io/#demo). Pick one of four legacy PHP 5 files, switch between all three scanners or a single tool, and compare PHP 7.0 against 7.2 to see warnings like `each()` appear. Toggle **Preview PHP 7 fix** to inspect the migrated code and watch the findings drop to zero.

The browser demo simulates the recorded scanner output over sample files and never uploads code. Read the [original Dockerfile](https://github.com/niklas-heer/php7-compatibility-checker/blob/master/Dockerfile) and [Makefile](https://github.com/niklas-heer/php7-compatibility-checker/blob/master/Makefile) for the real container setup.
