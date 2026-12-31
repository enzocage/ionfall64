#pragma once
#include <stddef.h>
void *memcpy(void *restrict dst, const void *restrict src, size_t count);
void *memset(void *dst, int value, size_t count);
size_t strlen(const char *str);
