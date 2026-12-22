/* ============================================================================
 * CPEN 211: the course's C examples (Lecture 16) as one program for CPUlator
 * (pick the RISC-V RV32 system, language C, paste, Compile and Load, Continue).
 * It shows 21 (the array sum) on LEDR, swaps two numbers through pointers,
 * draws on the VGA screen, then bounces a ball and copies SW to LEDR forever.
 * ============================================================================ */

/* Lecture 16: a device is just an address. volatile = really read/write it
 * every time (the compiler may not keep an old copy). */
volatile unsigned int *pLEDR = (unsigned int *) 0xFF200000;   /* red LEDs */
volatile unsigned int *pHEX  = (unsigned int *) 0xFF200020;   /* HEX3..HEX0, 1 = segment on */
volatile unsigned int *pSW   = (unsigned int *) 0xFF200040;   /* switches */
volatile unsigned int *pKEY  = (unsigned int *) 0xFF200050;   /* KEY[1:0], 1 = pressed */

/* Lecture 16: VGA. Each pixel is 2 bytes, colour = {5 red, 6 green, 5 blue} bits. */
typedef unsigned short pixel_t;
const pixel_t blk = 0x0000;
const pixel_t whi = 0xffff;
const pixel_t red = 0xf800;   /* upper 5 bits */
const pixel_t grn = 0x07e0;   /* middle 6 bits */
const pixel_t blu = 0x001f;   /* lower 5 bits */
volatile pixel_t *pVGA = (pixel_t *) 0x08000000;
const int vga_width   = 160;   /* DE10-Lite */
const int vga_height  = 120;
const int vga_y_shift = 8;     /* pixel (x, y) is pixel number (y << 8) + x */

/* An array is a pointer to its first element: a[i] is *(a + i). */
int sum_array(int *a, int n) {
  int sum = 0;
  for (int i = 0; i < n; i++)
    sum = sum + a[i];
  return sum;
}

/* Pass ADDRESSES, so the function can change the caller's variables. */
void swap(int *pa, int *pb) {
  int t = *pa;
  *pa = *pb;
  *pb = t;
}

void drawPixel(int x, int y, pixel_t colour) {
  *(pVGA + (y << vga_y_shift) + x) = colour;
}

/* Fill the rectangle from (0,0) to (max_x-1, max_y-1). */
void box(int max_x, int max_y, pixel_t colour) {
  for (int y = 0; y < max_y; y++)
    for (int x = 0; x < max_x; x++)
      drawPixel(x, y, colour);
}

/* Move the ball one step diagonally; pX and pY point to the caller's x and y. */
void ball(int *pX, int *pY) {
  int x = *pX, y = *pY;        /* copy of x, y */
  drawPixel(x++, y++, blk);    /* erase the old ball */
  if (x >= vga_width)  { x = 0; }
  if (y >= vga_height) { y = 0; }
  drawPixel(x, y, whi);
  *pX = x; *pY = y;            /* update the original x, y */
}

int main() {
  int a[5] = {5, -3, 12, 7, 0};
  *pLEDR = sum_array(a, 5);    /* 21 = 0b10101 on the LEDs */

  int x = 3, y = 7;
  swap(&x, &y);                /* now x = 7, y = 3 */
  *pHEX = 0x07;                /* the digit 7 on HEX0 (it's x) */

  box(vga_width, vga_height, blk);   /* clear the screen */
  box(20, 40, red);                  /* a red box in the corner */

  int bx = 0, by = 0;
  while (1) {                        /* bare metal: main never returns */
    ball(&bx, &by);
    *pLEDR = *pSW;                   /* copy the switches to the LEDs */
    for (volatile int i = 0; i < 100000; i++) ;   /* delay (volatile, or the compiler removes it) */
  }
}
