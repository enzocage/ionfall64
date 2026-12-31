#pragma once
#include <string.h>
#define OUT(name) __attribute__((export_name(#name))) name
#define CHIPS_IMPL
#define CHIPS_ASSERT(c) do { if (!(c)) __builtin_trap(); } while(0)
#define assert(c) CHIPS_ASSERT(c)
#include "vendor/chips_common.h"
#include "vendor/m6502.h"
#include "vendor/m6581.h"

void *memcpy(void *restrict d, const void *restrict s, size_t size) {
    return __builtin_memcpy(d, s, size);
}
void *memset(void *d, int v, size_t size) {
    return __builtin_memset(d, v, size);
}
size_t strlen(const char *s) {
    const char *p = s;
    while (*p) p++;
    return (size_t)(p - s);
}
