/* ============================================================================
 * CPEN 211 templates: C for CPUlator (pick the RISC-V RV32 system, language C)
 * Paste the whole file, Compile and Load, then Continue.
 * The JTAG UART box should show:  sum=21 max=12 neg=1 len=5 swap=7,3 bits=13 fact=120
 * Copy any function you need.
 * ============================================================================ */
#include <stdint.h>

/* ---- device addresses on the DE10-Lite (volatile: every read/write really happens) ---- */
#define LEDR_BASE  0xFF200000   /* red LEDs: write a bit pattern */
#define HEX_BASE   0xFF200020   /* HEX3..HEX0, 8 bits each; here 1 = segment ON (0x3f shows 0) */
#define SW_BASE    0xFF200040   /* switches: read */
#define KEY_BASE   0xFF200050   /* pushbuttons: read, 1 = pressed */
#define JTAG_UART  0xFF201000   /* [0] data, [1] control (WSPACE = bits 31-16) */
#define MTIME_BASE 0xFF202100   /* [0] mtime lo, [1] mtime hi, [2] mtimecmp lo, [3] mtimecmp hi */

volatile uint32_t *const LEDR = (uint32_t *) LEDR_BASE;
volatile uint32_t *const HEX  = (uint32_t *) HEX_BASE;
volatile uint32_t *const SW   = (uint32_t *) SW_BASE;
volatile uint32_t *const KEY  = (uint32_t *) KEY_BASE;
volatile uint32_t *const UART = (uint32_t *) JTAG_UART;
volatile uint32_t *const MTIME = (uint32_t *) MTIME_BASE;

/* ============================== PRINTING ============================== */

/* Send one character: wait until the UART has room, then write it. */
void put_char(char c) {
  while ((UART[1] >> 16) == 0) { }      /* WSPACE = 0 means full: poll */
  UART[0] = c;
}

/* Send a 0-terminated string. */
void put_str(const char *s) {
  while (*s != '\0') {
    put_char(*s);
    s++;
  }
}

/* Print a signed int in decimal. */
void put_int(int x) {
  char buf[12];
  int i = 0;
  unsigned u = x;
  if (x < 0) { put_char('-'); u = -(unsigned)x; }
  do {                                  /* digits come out last-first */
    buf[i++] = '0' + u % 10;
    u = u / 10;
  } while (u != 0);
  while (i > 0) put_char(buf[--i]);     /* print them in the right order */
}

/* ======================= ARRAYS, STRINGS, POINTERS ======================= */

int sum_array(const int *a, int n) {    /* a[i] is the same as *(a + i) */
  int total = 0;
  for (int i = 0; i < n; i++) total += a[i];
  return total;
}

int max_array(const int *a, int n) {    /* n >= 1 */
  int best = a[0];
  for (int i = 1; i < n; i++)
    if (a[i] > best) best = a[i];
  return best;
}

int count_neg(const int *a, int n) {
  int count = 0;
  for (int i = 0; i < n; i++)
    if (a[i] < 0) count++;
  return count;
}

int str_len(const char *s) {            /* walk a pointer to the 0 byte */
  const char *p = s;
  while (*p != '\0') p++;
  return p - s;
}

void str_copy(char *dst, const char *src) {
  while ((*dst++ = *src++) != '\0') { }
}

void swap(int *a, int *b) {             /* pass addresses so the caller's variables change */
  int t = *a;
  *a = *b;
  *b = t;
}

void reverse(int *a, int n) {
  for (int i = 0, j = n - 1; i < j; i++, j--) swap(&a[i], &a[j]);
}

int fact(int n) {                       /* recursive */
  if (n <= 1) return 1;
  return n * fact(n - 1);
}

/* ============================== BITS ============================== */

uint32_t set_bit(uint32_t x, int n)    { return x | (1u << n); }
uint32_t clear_bit(uint32_t x, int n)  { return x & ~(1u << n); }
uint32_t toggle_bit(uint32_t x, int n) { return x ^ (1u << n); }
uint32_t get_bit(uint32_t x, int n)    { return (x >> n) & 1u; }
uint32_t get_field(uint32_t x, int lo, int width) {   /* bits lo .. lo+width-1 */
  return (x >> lo) & ((1u << width) - 1u);
}

int count_ones(uint32_t x) {
  int c = 0;
  while (x != 0) { c += x & 1u; x >>= 1; }
  return c;
}

/* A struct: fields side by side in memory. p->x means (*p).x. */
struct point { int x, y; };
void move_point(struct point *p, int dx, int dy) { p->x += dx; p->y += dy; }

/* ========================== BOARD DEVICES ========================== */

const uint8_t digit_code[10] = {0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x67};

void show_digit(int d) { *HEX = digit_code[d]; }          /* on HEX0 */
void switches_to_leds(void) { *LEDR = *SW; }               /* call it in a loop */
void led_on(int n)  { *LEDR = *LEDR | (1u << n); }        /* read, modify, write back */
void led_off(int n) { *LEDR = *LEDR & ~(1u << n); }

void wait_key0(void) {                  /* wait for a press, then the release */
  while ((*KEY & 1u) == 0) { }
  while ((*KEY & 1u) != 0) { }
}

/* Busy-wait: mtime adds 1 every 10 ns, so ticks = 100000 is 1 ms. */
void delay(uint32_t ticks) {
  uint32_t start = MTIME[0];
  while ((uint32_t)(MTIME[0] - start) < ticks) { }   /* unsigned: works across a wrap */
}

/* Steady beat without drift: set the next deadline from the last one, not from now.
 *   uint32_t next = MTIME[0];
 *   while (1) { next += PERIOD; while ((int32_t)(MTIME[0] - next) < 0) { }  do_step(); }
 */

/* ============================== MAIN ============================== */

#ifndef TESTING
int main(void) {
  int a[5] = {5, -3, 12, 7, 0};
  put_str("sum=");  put_int(sum_array(a, 5));
  put_str(" max="); put_int(max_array(a, 5));
  put_str(" neg="); put_int(count_neg(a, 5));
  put_str(" len="); put_int(str_len("Hello"));
  int x = 3, y = 7;
  swap(&x, &y);
  put_str(" swap="); put_int(x); put_char(','); put_int(y);
  put_str(" bits="); put_int(set_bit(5, 3));
  put_str(" fact="); put_int(fact(5));
  put_char('\n');
  while (1) { }                         /* bare metal: never return from main */
}
#endif
