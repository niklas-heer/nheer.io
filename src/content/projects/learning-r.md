---
title: "Learning R"
tagline: "How close to 68% can you get with ten draws?"
summary: >-
  Draw numbers from a bell curve, compare two samples and run the same
  experiment in R. Based on a notebook I wrote while learning R in 2018.
category: web
status: experimental
visibility: public
repo: "niklas-heer/learning-r"
homepage: "https://learning-r.nheer.io/"
started: 2018-03-05
stack: ["R", "Jupyter", "JavaScript"]
cover: "./learning-r/cover.png"
coverAlt: "A histogram with the bars between −1 and 1 in green. The first 1,000 draws put 70.40% in that interval."
highlights:
  - "Grow a sample from 10 to 100,000 draws"
  - "Compare two runs on the same chart"
  - "Copy the R code to reproduce the result"
---

[Start with ten draws](https://learning-r.nheer.io/#demo). Set the sample size to 10 and leave the seed at 42. Nine numbers land between −1 and 1. That’s 90%. How far do you have to move the slider before you get close to 68%?

The numbers come from a normal distribution with a mean of zero and a standard deviation of one. About 68.27% of that distribution lies between −1 and 1. A bigger sample usually gets you closer, though the next few draws can take you further away. **Compare runs** keeps the first result on the chart while you draw another sample.

When I tried this in [my original R notebook](https://github.com/niklas-heer/learning-r/blob/master/law_of_large_numbers.ipynb), I got 68,587 hits in 100,000 draws. The browser demo includes R code that uses the same seed and sampling method as the chart, so you can check your own run.
