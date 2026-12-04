#include <iostream>
#include <vector>
#include <cmath>
#include <algorithm>

constexpr int BLOCK_SIZE = 8;
constexpr double PI = 3.14159265358979323846;

// Basic 8x8 structural block
struct Block {
    double data[BLOCK_SIZE][BLOCK_SIZE];
};

// Standard JPEG/MPEG Quantization Matrix (determines compression ratio)
const double QUANT_MATRIX[BLOCK_SIZE][BLOCK_SIZE] = {
    {16, 11, 10, 16, 24,  40,  51,  61},
    {12, 12, 14, 19, 26,  58,  60,  55},
    {14, 13, 16, 24, 40,  57,  69,  56},
    {14, 17, 22, 29, 51,  87,  80,  62},
    {18, 22, 37, 56, 68,  109, 103, 77},
    {24, 35, 55, 64, 81,  104, 113, 92},
    {49, 64, 78, 87, 103, 121, 120, 101},
    {72, 92, 95, 98, 112, 100, 103, 99}
};

// 1. Forward 2D Discrete Cosine Transform (DCT-II)
Block forwardDCT(const Block& input) {
    Block out{};
    for (int u = 0; u < BLOCK_SIZE; ++u) {
        for (int v = 0; v < BLOCK_SIZE; ++v) {
            double sum = 0.0;
            for (int x = 0; x < BLOCK_SIZE; ++x) {
                for (int y = 0; y < BLOCK_SIZE; ++y) {
                    sum += input.data[x][y] * 
                           std::cos(((2 * x + 1) * u * PI) / 16.0) * 
                           std::cos(((2 * y + 1) * v * PI) / 16.0);
                }
            }
            double cu = (u == 0) ? (1.0 / std::sqrt(2.0)) : 1.0;
            double cv = (v == 0) ? (1.0 / std::sqrt(2.0)) : 1.0;
            out.data[u][v] = 0.25 * cu * cv * sum;
        }
    }
    return out;
}

// 2. Quantization Stage
Block quantize(const Block& dctBlock, double qualityScale) {
    Block out{};
    for (int r = 0; r < BLOCK_SIZE; ++r) {
        for (int c = 0; c < BLOCK_SIZE; ++c) {
            // Apply scale factor to adjust target bit-rate/quality dynamically
            double qValue = QUANT_MATRIX[r][c] * qualityScale;
            out.data[r][c] = std::round(dctBlock.data[r][c] / qValue);
        }
    }
    return out;
}

int main() {
    // Simulated 8x8 pixel residual block (e.g., Luma channel difference values)
    Block residualBlock = {{
        {52, 55, 61, 66, 70, 61, 64, 73},
        {63, 59, 55, 90, 109, 85, 69, 72},
        {62, 59, 68, 113, 144, 104, 66, 73},
        {63, 58, 71, 122, 154, 106, 70, 69},
        {67, 61, 68, 104, 126, 88, 68, 70},
        {79, 65, 60, 70, 77, 68, 58, 75},
        {85, 71, 64, 59, 55, 61, 65, 83},
        {87, 79, 69, 68, 65, 76, 78, 94}
    }};

    std::cout << "[Step 1] Executing Forward 2D-DCT...\n";
    Block dct = forwardDCT(residualBlock);

    std::cout << "[Step 2] Executing Quantization (Quality Scale: 1.0)...\n";
    Block quantized = quantize(dct, 1.0);

    std::cout << "\nResulting Quantized Coefficients (Note all the zeros!):\n";
    for (int r = 0; r < BLOCK_SIZE; ++r) {
        for (int c = 0; c < BLOCK_SIZE; ++c) {
            std::cout << quantized.data[r][c] << "\t";
        }
        std::cout << "\n";
    }

    return 0;
}
