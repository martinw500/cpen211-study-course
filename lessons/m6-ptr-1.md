# Arrays and strings

```video
6Hk2aE_SRzY | Arrays in C are easy! · Bro Code · 11 min
90gFFdzuZMw | Working with character arrays and "strings" in C · Engineer Man · 6 min
```

By the end of this lesson you can declare and loop over a C array, say what happens when an index runs past the end, and write string functions that walk to the 0 byte that ends every C string.

## Step 1: An array is a row of boxes in memory

Memory is one long row of bytes, and each byte has a number, its **address**. When the CPU reads memory it puts that number on the address wires, and the memory's decoder picks the matching row, exactly like the memory arrays in [Memory arrays: rows, columns and bit cells](#/m4-mem-1). An `int` is 4 bytes, so it fills 4 neighbouring addresses ([Memory is a numbered list of bytes: lw and sw](#/m5-mem-1)).

An **array** is several values of one type, side by side in memory, under one name:

```c
int a[5] = {3, 1, 4, 1, 5};    // five ints, filled in order
```

`a[0]` is the first element and `a[4]` is the last. There is no `a[5]`. Indexing works as in Java. The difference is what you can see underneath: the five `int`s sit 4 bytes apart, so `a[i]` is at the address of `a[0]` plus 4 × i. (Module 5's [Walking through arrays](#/m5-br-4) walks an array this way in assembly.) Say the array starts at address 0x100:

| address | value | name |  |
|---|---|---|---|
| 0x100 | 3 | a[0] |  |
| 0x104 | 1 | a[1] |  |
| 0x108 | 4 | a[2] | 0x100 + 4*2 |
| 0x10C | 1 | a[3] |  |
| 0x110 | 5 | a[4] |  |

A function can take an array as a parameter. Write `int a[]` with empty brackets, and pass the number of elements as a second parameter (step 3 shows why it must).

```quiz
An array `int t[8]` starts at address 0x200. What is the address of `t[3]`? Type it in hex, with or without `0x`.

= 0x20C
= 20c
hint: Each `int` is 4 bytes, so `t[3]` is 3 × 4 = 12 bytes after `t[0]`.
hint: 12 in hex is C.

> `t[3]` is 3 × 4 = 12 bytes past the start. 0x200 + 12 = 0x200 + 0xC = 0x20C. The number of elements (8) does not matter here; only the index and the size of one element do.
```

```code
title: Add up an array
lang: c
hint: Press Check. The starter skips the first element.
hint: The first element is `a[0]`, and the last one you may read is `a[n - 1]`.
hint: `for (int i = 0; i < n; i++) { total = total + a[i]; }`
Write `int sum(int a[], int n)`: the sum of the first `n` elements of `a`. With `n` = 0 the sum is 0.

~~~starter
int sum(int a[], int n) {
  int total = 0;
  for (int i = 1; i < n; i++) {
    total = total + a[i];
  }
  return total;
}
~~~
~~~check
int a[5] = {3, 1, 4, 1, 5};
CHECK("sum of {3, 1, 4, 1, 5}", 14, sum(a, 5));
CHECK("sum of the first 2: {3, 1}", 4, sum(a, 2));
CHECK("n = 0 gives 0", 0, sum(a, 0));
int b[3] = {-10, 20, 7};
CHECK("sum of {-10, 20, 7}", 17, sum(b, 3));
~~~
~~~solution
int sum(int a[], int n) {
  int total = 0;
  for (int i = 0; i < n; i++) {
    total = total + a[i];
  }
  return total;
}
~~~
```

## Step 2: Nothing checks the index

Java stops a bad index with an `ArrayIndexOutOfBoundsException`. C does not check at all. `a[i]` is only "the address of `a[0]` plus 4 × i", and the CPU reads or writes whatever box that address names. From DDCA Appendix C (C.11, Mistake eC.3), "Indexing past last element of array":

```c
int array[10];
array[10] = 42;     // index is 0-9
```

`array[10]` is the 4 bytes just after the array. Some other variable may live there, and the 42 silently replaces it. In Lecture 14 (Oct 27) the instructor put the bare-metal attitude this way: "You want memory, you just grab it." Nothing on the board stops you.

The most common way to do this by accident is a loop with `<=`:

```c
for (int i = 0; i <= n; i++)    // runs n + 1 times: reads a[n], one past the end
```

On this page, on a Mac, the run stops with a message such as `stack-buffer-overflow`: a checker added by the page's compiler caught the bad address. On Windows, and on the board, there is no such checker: the loop reads whatever is next in memory and you get a wrong answer.

```quiz
`int s[4] = {9, 9, 9, 9};` is followed in memory by `int total = 0;`. The code runs `for (int i = 0; i <= 4; i++) s[i] = 0;` on the board. What happens?

- [ ] The loop stops at `s[3]`, because C knows that the array has 4 elements. :: An array in C does not carry its length. Nothing compares `i` with 4 except the loop test you wrote.
- [ ] The program stops with an error message when `i` becomes 4. :: The board has no checker. Only the page's compiler adds one, and only on a Mac.
- [ ] The compiler refuses the loop, because `i <= 4` can reach an index that does not exist. :: The compiler does not track which values `i` takes. The loop compiles.
- [x] All four elements become 0, and so does the box after them, which may be `total`.

> `s[4]` is just the address of `s[0]` plus 16. The CPU writes 0 there. If `total` lives in that box, `total` is changed even though no line names it. Bugs like this show up far away from the line that caused them.
```

```code
title: Fix the off-by-one
lang: c
hint: Press Check. The starter counts one element too many.
hint: The valid indexes are 0 up to `n - 1`. Which comparison in the loop lets `i` reach `n`?
hint: `for (int i = 0; i < n; i++)`
`count_negative(a, n)` should count how many of the first `n` elements are below 0. It reads one element too many. Fix it. (The check passes a longer array, so the extra read hits a real element and gives a wrong count instead of a crash.)

~~~starter
int count_negative(int a[], int n) {
  int count = 0;
  for (int i = 0; i <= n; i++) {
    if (a[i] < 0) {
      count++;
    }
  }
  return count;
}
~~~
~~~check
int d[7] = {-1, 2, -3, 0, 5, -6, -7};
CHECK("first 5 of {-1, 2, -3, 0, 5, -6, -7}", 2, count_negative(d, 5));
CHECK("first 3 of {-1, 2, -3, 0, 5, -6, -7}", 2, count_negative(d, 3));
CHECK("first 1: {-1}", 1, count_negative(d, 1));
CHECK("first 6", 3, count_negative(d, 6));
CHECK("n = 0", 0, count_negative(d, 0));
~~~
~~~solution
int count_negative(int a[], int n) {
  int count = 0;
  for (int i = 0; i < n; i++) {
    if (a[i] < 0) {
      count++;
    }
  }
  return count;
}
~~~
```

## Step 3: An array does not know its length

A Java array has `.length`. A C array has no such field. Where the array is declared, you can work the count out with `sizeof`, which gives bytes ([Types and sizes](#/m6-c-2)). `sizeof` works on a variable as well as on a type, and for a variable the brackets can be left out:

```c
int days[] = {31, 28, 31};                  // the compiler counts 3 elements
int n = sizeof days / sizeof days[0];       // 12 bytes / 4 bytes = 3
```

This only works where `days` was declared. When you pass an array to a function, C does not copy the boxes. It passes only the **address of element 0**, the number 0x100 from step 1. Inside the function, `int a[]` is that address, and `sizeof a` is the size of an address, not of the array. So every function that takes an array also needs the count as a parameter. [Pointer arithmetic](#/m6-ptr-4) shows this address directly.

From DDCA Exercise 6.15 (Module 5 wrote the assembly version of this function, as Exercise 6.17):

> Write a function in a high-level language for `int find42(int array[], int size)`. `size` specifies the number of elements in `array`, and `array[]` specifies the base address of the array. The function should return the index number of the first array entry that holds the value 42. If no array entry is 42, it should return the value –1. Clearly comment your code.

```code
title: Find the first 42
lang: c
hint: Press Check. The starter returns the index of the *last* 42, not the first.
hint: As soon as you find a 42, return its index right away. Only after the loop has looked at every element do you know there is none.
hint: Inside the loop: `if (array[i] == 42) { return i; }`. After the loop: `return -1;`
DDCA Exercise 6.15, quoted above. Write `int find42(int array[], int size)`.

~~~starter
int find42(int array[], int size) {
  int found = -1;
  for (int i = 0; i < size; i++) {
    if (array[i] == 42) {
      found = i;
    }
  }
  return found;
}
~~~
~~~check
int a[4] = {7, 42, 3, 42};
CHECK("{7, 42, 3, 42}: the first 42 is at index 1", 1, find42(a, 4));
int b[3] = {1, 2, 3};
CHECK("{1, 2, 3}: no 42", -1, find42(b, 3));
CHECK("size 0: no 42", -1, find42(a, 0));
int c[2] = {42, 0};
CHECK("{42, 0}: index 0", 0, find42(c, 2));
CHECK("{7, 42, 3, 42} with size 1: the 42 is not inside", -1, find42(a, 1));
~~~
~~~solution
// Returns the index of the first element equal to 42, or -1 if there is none.
int find42(int array[], int size) {
  for (int i = 0; i < size; i++) {   // look at elements 0 .. size-1
    if (array[i] == 42) {
      return i;                       // first 42: stop here
    }
  }
  return -1;                          // looked at all of them: no 42
}
~~~
```

```quiz
A student wants `find42` to work out the length by itself, and writes `int size = sizeof array / sizeof array[0];` inside the function. Why does that fail?

- [ ] `sizeof` counts elements, not bytes, so the division is not needed. :: `sizeof` gives bytes. `sizeof days / sizeof days[0]` is right where the array is declared.
- [x] Inside the function, `array` is just an address, so `sizeof array` measures an address.
- [ ] It works, but only if the array has exactly 10 elements. :: The answer has nothing to do with the real length. The function never received that length.
- [ ] `sizeof` may only be used inside `main`, the function where the array was first declared. :: `sizeof` works anywhere. The problem is what `array` is inside the function.

> Passing an array passes one number: where it starts. The length is not sent along. `sizeof array` then gives the size of an address (4 bytes on the board, 8 on this laptop), and the division gives a meaningless 1 or 2. The compiler even warns about it. Pass the size as a parameter instead.
```

## Step 4: A string is bytes ending in 0

C has no `String` type. Text is stored as **characters**, one byte each, using the ASCII code: 'A' is 65 (0x41), 'B' is 66, 'a' is 97, the digit '0' is 48, and the newline `\n` is 10 ([Text is bytes: ASCII and strings](#/m5-mem-3)). C's type for one byte of text is `char`. `'A'` in single quotes is just the number 65.

A **string** is a `char` array with one extra byte at the end, the value 0, written `'\0'`. That 0 byte (the **terminator**) is how code knows where the text stops, because, as step 3 showed, the array does not carry its length. Lecture 18 (Nov 12) calls this being "null terminated". Double quotes build that array for you:

```c
char word[] = "CAT";      // 4 bytes: 'C', 'A', 'T', 0
```

| address | value | char |  |
|---|---|---|---|
| 0x300 | 67 | 'C' |  |
| 0x301 | 65 | 'A' |  |
| 0x302 | 84 | 'T' |  |
| 0x303 | 0 | '\0' | the terminator |

`printf` prints one `char` with `%c` and a whole string with `%s`. `%s` prints bytes until it reaches the 0:

```c
printf("%c %d %s\n", word[0], word[0], word);   // prints:  C 67 CAT
```

To find the length, walk until the 0. (Module 5's [Walking through strings](#/m5-br-5) does the same walk in assembly.) A parameter `const char s[]` is a string the function promises not to change.

```quiz
How many bytes does `"Hi\n"` take in memory?

= 4
hint: Count each character, and remember that `\n` is one byte, not two.
hint: Then add the byte that every double-quoted string ends with.

> 'H', 'i', the newline (one byte, 10) and the terminator 0: four bytes. `\n` is written with two characters in the source code, but it is one byte in memory.
```

```code
title: The length of a string
lang: c
hint: Press Check. The starter stops at the first space, not at the end.
hint: The string ends at the byte `'\0'`. Count the characters before it.
hint: `while (s[n] != '\0') { n++; }` then `return n;`
Write `int my_strlen(const char s[])`: the number of characters before the terminator. (C already has `strlen`, so ours has a different name.)

~~~starter
int my_strlen(const char s[]) {
  int n = 0;
  while (s[n] != ' ' && s[n] != '\0') {
    n++;
  }
  return n;
}
~~~
~~~check
CHECK("my_strlen(\"CAT\")", 3, my_strlen("CAT"));
CHECK("my_strlen(\"\") is 0", 0, my_strlen(""));
CHECK("my_strlen(\"hello world\")", 11, my_strlen("hello world"));
CHECK("my_strlen(\"Hi\\n\") (the newline counts)", 3, my_strlen("Hi\n"));
~~~
~~~solution
int my_strlen(const char s[]) {
  int n = 0;
  while (s[n] != '\0') {
    n++;
  }
  return n;
}
~~~
```

## Step 5: Put it together: why the terminator matters

Every string function trusts two things: the 0 is there, and the destination has room. From DDCA Exercise 6.16, the textbook's `strcpy` (string copy), which copies `src` into `dst`:

```c
// C code
void strcpy(char dst[], char src[]) {
  int i = 0;
  do {
    dst[i] = src[i];
  } while (src[i++]);
}
```

`src[i++]` uses `i` and then adds 1 to it. The loop stops after copying the 0, because 0 counts as false. The textbook's margin note warns that this function "has no way of knowing that dst has enough space to receive src". A long `src` writes bytes past the end of `dst`, over whatever is next in memory. That is a **buffer overflow**, and the note says the Blaster worm used one to cause "an estimated $525 million in damages in 2003".

```quiz
Based on DDCA Exercise 6.16: `char dst[3];` and the textbook's `strcpy(dst, "CAT")` run on the board. What happens?

- [x] All 4 bytes are written, and the 0 lands in the byte after `dst`.
- [ ] `dst` holds "CA", because the copy stops when `dst` is full. :: `strcpy` is never told how big `dst` is. It stops only when it has copied the 0 from `src`.
- [ ] Nothing is copied, because "CAT" is longer than `dst` can hold. :: Nothing compares the lengths. The loop just starts copying.
- [ ] `dst` holds "CAT", and its missing terminator is simply left out. :: The `do`/`while` copies the 0 before it tests it, so the 0 is always written.

> "CAT" is 4 bytes with its terminator, and `dst` has 3. The fourth write goes to the address just after `dst`, changing whatever variable is there. On this page (on a Mac) the run stops with `stack-buffer-overflow`; on the board it silently corrupts memory.
```

Now join two strings. From DDCA Exercise 6.40(a) (Module 5 did part (b), the assembly):

> Write high-level code for a function called concat that concatenates (joins together) the two strings: `void concat(char string1[], char string2[], char stringconcat[])`. The function does not return a value. It concatenates string1 and string2 and places the resulting string in stringconcat. You may assume that the character array stringconcat is large enough to accommodate the concatenated string. Clearly comment your code.

```code
title: Join two strings
lang: c
hint: Press Check. The starter copies both strings but forgets something at the end.
hint: Copy `string1` up to (not including) its 0. Then copy `string2` from where you stopped. The result needs its own terminator.
hint: Keep a second index `j` for `stringconcat`. After both loops: `stringconcat[j] = '\0';`
DDCA Exercise 6.40(a), quoted above. Write `concat`. (The check fills `stringconcat` with `X`s first, like the leftover bytes real memory would hold, so a missing terminator shows up.)

~~~starter
void concat(char string1[], char string2[], char stringconcat[]) {
  int j = 0;
  for (int i = 0; string1[i] != '\0'; i++) {
    stringconcat[j] = string1[i];
    j++;
  }
  for (int i = 0; string2[i] != '\0'; i++) {
    stringconcat[j] = string2[i];
    j++;
  }
}
~~~
~~~check
char out[20];
memset(out, 'X', 19); out[19] = '\0';
concat("CAT", "DOG", out);
CHECK_STR("concat(\"CAT\", \"DOG\")", "CATDOG", out);
memset(out, 'X', 19); out[19] = '\0';
concat("", "abc", out);
CHECK_STR("concat(\"\", \"abc\")", "abc", out);
memset(out, 'X', 19); out[19] = '\0';
concat("hi ", "", out);
CHECK_STR("concat(\"hi \", \"\")", "hi ", out);
memset(out, 'X', 19); out[19] = '\0';
concat("", "", out);
CHECK_STR("concat(\"\", \"\") is empty", "", out);
~~~
~~~solution
// Copies string1, then string2, into stringconcat, and ends it with a 0.
void concat(char string1[], char string2[], char stringconcat[]) {
  int j = 0;                                   // next free byte in stringconcat
  for (int i = 0; string1[i] != '\0'; i++) {   // copy string1 without its 0
    stringconcat[j] = string1[i];
    j++;
  }
  for (int i = 0; string2[i] != '\0'; i++) {   // then string2 without its 0
    stringconcat[j] = string2[i];
    j++;
  }
  stringconcat[j] = '\0';                      // the result's own terminator
}
~~~
```

## Recap

- `int a[5]` is five `int`s side by side. `a[i]` is at the address of `a[0]` plus 4 × i, and the last element is `a[4]`.
- Nothing checks the index. `a[n]` reads or writes the box after the array, so loops use `i < n`, not `i <= n`.
- An array passed to a function is only the address of element 0. `sizeof` cannot find the length there, so pass the count too.
- A string is a `char` array ending in the byte 0. `"CAT"` is 4 bytes. `'A'` is the number 65.
- String code walks to the 0, and every string it builds needs its own 0 at the end. A copy into a too-small array overwrites memory.
