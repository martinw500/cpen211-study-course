/* ============================================================================
 * CPEN 211 template: a timer interrupt in C (CPUlator, RISC-V RV32, language C)
 * This is Lecture 18's example (slides 30-36), put together as one program.
 * Every second the timer interrupts; the ISR adds 1 to counter; main shows it on the LEDs.
 * ============================================================================ */
#include <stdint.h>

#define LEDR_BASE   0xFF200000
#define MTIMER_BASE 0xFF202100      /* [0] mtime lo, [1] hi, [2] mtimecmp lo, [3] hi */
#define CLOCK_RATE  100000000       /* mtime ticks per second */

volatile int counter = 0;           /* shared with the ISR: volatile */
volatile uint32_t *mtime_ptr = (uint32_t *) MTIMER_BASE;
const uint64_t PERIOD = (uint64_t) CLOCK_RATE;

/* Part 1: write a 64-bit mtime or mtimecmp, 32 bits at a time */
void set_mtimer(volatile uint32_t *time_ptr, uint64_t new_time64) {
  *(time_ptr + 0) = (uint32_t) 0;                   /* stop hi from changing before lo is set */
  *(time_ptr + 1) = (uint32_t)(new_time64 >> 32);   /* hi */
  *(time_ptr + 0) = (uint32_t) new_time64;          /* lo */
}

/* Part 2: read the 64-bit value; re-read if hi changed in between */
uint64_t get_mtimer(volatile uint32_t *time_ptr) {
  uint32_t mtime_h, mtime_l;
  do {
    mtime_h = *(time_ptr + 1);
    mtime_l = *(time_ptr + 0);
  } while (mtime_h != *(time_ptr + 1));
  return ((uint64_t) mtime_h << 32) | mtime_l;
}

/* Part 3: first deadline = the end of the next PERIOD */
void setup_mtimecmp(void) {
  uint64_t mtime64 = get_mtimer(mtime_ptr);
  mtime64 = (mtime64 / PERIOD + 1) * PERIOD;
  set_mtimer(mtime_ptr + 2, mtime64);              /* +2 = mtimecmp */
}

/* Part 5: the ISR: remove the cause (next deadline = old one + PERIOD), then do the job */
void mtimer_ISR(void) {
  uint64_t mtimecmp64 = get_mtimer(mtime_ptr + 2);
  mtimecmp64 += PERIOD;                            /* += : no drift. "= PERIOD" would fire forever */
  set_mtimer(mtime_ptr + 2, mtimecmp64);
  counter = counter + 1;
}

/* Part 6: the handler. The attribute makes the compiler save registers and end with mret. */
static void handler(void) __attribute__ ((interrupt ("machine")));
void handler(void) {
  int mcause_value;
  __asm__ volatile( "csrr %0, mcause" : "=r"(mcause_value) );
  if (mcause_value == 0x80000007)                  /* machine timer */
    mtimer_ISR();
}

/* Part 7: CPU setup, in the safe order (master switch on last) */
void setup_cpu_irqs(uint32_t new_mie_value) {
  uint32_t mstatus_value, mtvec_value, old_mie_value;
  mstatus_value = 0b1000;                          /* mstatus bit 3 = MIE */
  mtvec_value   = (uint32_t) &handler;
  __asm__ volatile( "csrc mstatus, %0" :: "r"(mstatus_value) );   /* master off */
  __asm__ volatile( "csrw mtvec, %0"   :: "r"(mtvec_value) );     /* install handler */
  __asm__ volatile( "csrr %0, mie"     : "=r"(old_mie_value) );
  __asm__ volatile( "csrc mie, %0"     :: "r"(old_mie_value) );   /* clear old enables */
  __asm__ volatile( "csrs mie, %0"     :: "r"(new_mie_value) );   /* enable the new ones */
  __asm__ volatile( "csrs mstatus, %0" :: "r"(mstatus_value) );   /* master on */
}

/* Part 4: main */
int main(void) {
  volatile int *LEDR_ptr = (int *) LEDR_BASE;
  setup_mtimecmp();
  setup_cpu_irqs(0x80);                            /* mie bit 7: machine timer */
  while (1) {
    *LEDR_ptr = counter;
  }
}
