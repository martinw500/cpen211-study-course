# Course practice: timing

Questions from the course's own material, plus new ones, on everything in this unit: setup, hold, clock-to-Q, the fastest clock, skew, and synchronizers. Take your time and use the hints.

## From the lectures

Lecture 6 (Sep 29) used one example for both constraints: flip-flops with `tccq` = 30 ps, `tpcq` = 50 ps, `tsetup` = 60 ps and `thold` = 70 ps. Each logic gate has `tpd` = 35 ps and `tcd` = 25 ps. The longest path has three gates, and the shortest has one.

```quiz
From Lecture 6 (Sep 29): with the numbers above, what is the smallest clock period in ps that meets the setup constraint?

= 215
hint: `Tc >= tpcq + tpd + tsetup`, and the critical path has three gates.
hint: 50 + 3 x 35 + 60.

> 50 + 105 + 60 = 215 ps. In the lecture the instructor first added it up to 145 ps by mistake, and then corrected it to 215.
```

```quiz
From Lecture 6 (Sep 29): same circuit, the shortest path has one gate. Does the hold constraint `tccq + tcd > thold` hold?

- [ ] Yes: 30 + 25 = 55 ps, and that is more than the 50 ps of `tpcq`. :: `tpcq` is not in the hold constraint. The comparison is with `thold` = 70 ps.
- [ ] Yes, because the setup constraint is met at 215 ps. :: The two constraints are independent. A circuit can meet one and fail the other.
- [x] No: 30 + 25 = 55 ps, which is less than `thold` = 70 ps.
- [ ] It depends on the clock period, so more information is needed. :: The clock period is not in the hold constraint. Everything needed is given.

> New data can reach R2 55 ps after the edge, but R2 needs D unchanged until 70 ps. The hold constraint fails, and no clock speed fixes it.
```

```quiz
From Lecture 6 (Sep 29), right after the setup question: "Hold time problems occur because your logic is too fast. How do you fix that?" Which fixes help? Select all.

- [x] Add a buffer to the short path.
- [ ] Make the clock slower. :: The clock period is not in the hold constraint, so a slower clock changes nothing.
- [ ] Replace the gates on the short path with faster ones. :: Faster gates have a smaller `tcd`, so the new data arrives even sooner.
- [x] Use flip-flops with a smaller `thold`.

> Hold is met when `tccq + tcd` is larger than `thold`. A buffer raises `tcd`. A flip-flop with a smaller `thold` lowers the other side. A slower clock does nothing, and faster gates make it worse.
```

```quiz
From Lecture 9 (Oct 8), the slide on Mealy machines says they generally have "fewer states than Moore" and "often a slower clock period", because the "next-state logic is more complex" and "logic for outputs is more complex, often glitchy". Why would more complex logic mean a slower clock?

- [ ] Because more gates draw more current, and the clock slows down to save power. :: The clock does not slow itself. Its period is chosen to be at least as long as the setup constraint needs.
- [ ] Because Mealy machines use more flip-flops, and each one adds a full period. :: Mealy machines usually need *fewer* states, and flip-flops do not each add a period.
- [x] The critical path's `tpd` is larger, and `Tc` must cover it.
- [ ] Because the hold constraint grows with the number of gates. :: More gates make `tcd` larger if anything. The setup constraint is the one that grows.

> A longer critical path costs more `tpd`, and the period must cover it. The slide's last note says the simple sequence detector is too small to show this effect.
```

## Based on Lab 6

```quiz
Based on Lab 6: the sending board must hold its valid and data signals constant "for at least 3 cycles so the receiver has time to recognize the inputs even if its clock is faster." The receiver synchronizes every signal and reads the data one cycle after it sees valid. Why would holding them for just 1 cycle be risky?

- [ ] A flip-flop needs three clock edges in a row before it can copy a value. :: A flip-flop copies D at a single edge. The extra cycles are for the receiver, not for one flip-flop.
- [x] A bit can come out a cycle late, or be missed, before it is read.
- [ ] The wire between the two boards takes about three cycles to cross. :: A short wire takes well under a nanosecond, and one cycle at 50 MHz is 20 ns.
- [ ] The synchronizer has to warm up for three cycles before it starts working. :: Nothing warms up. The synchronizer simply delays each signal by up to two edges.

> Any of the bits can hit an aperture and come out of its synchronizer one cycle later than the others, and the two clocks drift, so one sending cycle may fall between two receiving edges. The receiver reads the data one cycle after valid, so the data must still be steady then. Holding everything for 3 cycles covers all of that.
```

## New questions

The C checks work as in [Setup, hold and clock-to-Q](#/m3-time-1): write each function as in Java, with no class around it.

```code
title: A timing report
lang: c
hint: Check hold first: it needs `tccq + tcd > thold`. If it fails, return -1.
hint: Otherwise the period is `tpcq + tpd + tsetup` and the frequency in MHz is `1000000 / period`.
hint: `if (tccq + tcd <= thold) return -1; return 1000000 / (tpcq + tpd + tsetup);`
Write `int timing_report(int tccq, int tpcq, int tsetup, int thold, int tcd, int tpd)`: the highest clock frequency in MHz, or -1 if the hold constraint fails (no frequency works). No skew.

~~~starter
int timing_report(int tccq, int tpcq, int tsetup, int thold, int tcd, int tpd) {
  return 1000000 / (tpcq + tpd + tsetup);
}
~~~
~~~check
CHECK("Lecture 6, hold fails: 30 + 25 < 70", -1, timing_report(30, 50, 60, 70, 25, 105));
CHECK("Lecture 6 with a buffer: 30 + 50 > 70", 4651, timing_report(30, 50, 60, 70, 50, 105));
CHECK("new circuit, 20 + 30 > 40: 250 ps", 4000, timing_report(20, 45, 55, 40, 30, 150));
CHECK("new circuit, 20 + 15 < 40", -1, timing_report(20, 45, 55, 40, 15, 150));
CHECK("exactly equal fails: 20 + 20 = 40", -1, timing_report(20, 45, 55, 40, 20, 150));
~~~
~~~solution
int timing_report(int tccq, int tpcq, int tsetup, int thold, int tcd, int tpd) {
  if (tccq + tcd <= thold) return -1;
  return 1000000 / (tpcq + tpd + tsetup);
}
~~~
```

```code
title: How many buffers?
lang: c
hint: Each buffer adds `tbuf` to `tcd`. Try 0, 1, 2, ... buffers until the hold constraint is met.
hint: Use a loop: `while (tccq + tcd + n * tbuf <= thold) n++;`
hint: `int n = 0; while (tccq + tcd + n * tbuf <= thold) n++; return n;`
Write `int buffers_needed(int tccq, int tcd, int thold, int tbuf)`: the fewest buffers (each adding `tbuf` ps to the short path) that make `tccq + tcd > thold`.

~~~starter
int buffers_needed(int tccq, int tcd, int thold, int tbuf) {
  return 0;
}
~~~
~~~check
CHECK("Lecture 6: 55 -> 80 with one 25 ps buffer", 1, buffers_needed(30, 25, 70, 25));
CHECK("already fine", 0, buffers_needed(30, 50, 70, 25));
CHECK("equal is not enough: 30 + 40 vs 70", 1, buffers_needed(30, 40, 70, 10));
CHECK("needs three 20 ps buffers", 3, buffers_needed(10, 10, 70, 20));
~~~
~~~solution
int buffers_needed(int tccq, int tcd, int thold, int tbuf) {
  int n = 0;
  while (tccq + tcd + n * tbuf <= thold) n++;
  return n;
}
~~~
```

```quiz
A new circuit has `tccq` = 40, `tpcq` = 60, `tsetup` = 50, `thold` = 30, `tcd` = 60 and `tpd` = 250 ps, and runs at `Tc` = 400 ps. What is the most clock skew in ps that both constraints allow together?

= 40
hint: Setup allows `Tc - (tpcq + tpd + tsetup)`. Hold allows `(tccq + tcd) - thold`.
hint: Setup: 400 - 360. Hold: 100 - 30. Take the smaller.

> Setup allows 400 - (60 + 250 + 50) = 40 ps. Hold allows (40 + 60) - 30 = 70 ps. Both must hold, so the circuit tolerates at most 40 ps of skew, set by setup.
```

## Recap

- Setup is `Tc >= tpcq + tpd + tsetup`. Hold is `tccq + tcd > thold`, with no `Tc` in it.
- Slow the clock or speed up the critical path for setup. Add buffers on short paths for hold.
- Skew budgets: setup allows `Tc - (tpcq + tpd + tsetup)`, hold allows `(tccq + tcd) - thold`. The smaller one is the limit.
- A synchronizer lowers the chance of failure from asynchronous inputs, and the sender holds signals for several cycles.
