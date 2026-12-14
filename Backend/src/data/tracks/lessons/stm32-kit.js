// Shared pieces of the STM32 course
const video = (id, title, channel, language, minutes) => ({ id, title, channel, language, minutes });
const code = (lines) => lines.join("\n");

const lesson = (id, part, week, title, topics, { videos = [], points, code: source, tasks, expect, mistakes, ask }) =>
    ({ id, part, week, title, topics, videos, points, example: { code: source }, tasks, expect, mistakes, ask });

// f446.h: the registers the course uses, checked against ST's stm32f446xx.h
const REGISTERS = [
    ["FLASH", [["FLASH_ACR", 0x40023c00]]],
    ["Clocks", [["RCC_CR", 0x40023800], ["RCC_PLLCFGR", 0x40023804], ["RCC_CFGR", 0x40023808], ["RCC_AHB1ENR", 0x40023830], ["RCC_APB1ENR", 0x40023840], ["RCC_APB2ENR", 0x40023844], ["RCC_CSR", 0x40023874]]],
    ["GPIO", [["GPIOA_MODER", 0x40020000], ["GPIOA_ODR", 0x40020014], ["GPIOA_BSRR", 0x40020018], ["GPIOA_AFRL", 0x40020020],
        ["GPIOB_MODER", 0x40020400], ["GPIOB_OTYPER", 0x40020404], ["GPIOB_PUPDR", 0x4002040c], ["GPIOB_BSRR", 0x40020418], ["GPIOB_AFRL", 0x40020420], ["GPIOB_AFRH", 0x40020424],
        ["GPIOC_MODER", 0x40020800], ["GPIOC_IDR", 0x40020810]]],
    ["External interrupts", [["SYSCFG_EXTICR4", 0x40013814], ["EXTI_IMR", 0x40013c00], ["EXTI_FTSR", 0x40013c0c], ["EXTI_PR", 0x40013c14]]],
    ["Core: SysTick and NVIC", [["SYST_CSR", 0xe000e010], ["SYST_RVR", 0xe000e014], ["SYST_CVR", 0xe000e018], ["NVIC_ISER0", 0xe000e100], ["NVIC_ISER1", 0xe000e104]]],
    ["Timers", [["TIM2_CR1", 0x40000000], ["TIM2_CCMR1", 0x40000018], ["TIM2_CCER", 0x40000020], ["TIM2_PSC", 0x40000028], ["TIM2_ARR", 0x4000002c], ["TIM2_CCR1", 0x40000034],
        ["TIM6_CR1", 0x40001000], ["TIM6_DIER", 0x4000100c], ["TIM6_SR", 0x40001010], ["TIM6_EGR", 0x40001014], ["TIM6_PSC", 0x40001028], ["TIM6_ARR", 0x4000102c]]],
    ["ADC", [["ADC1_SR", 0x40012000], ["ADC1_CR2", 0x40012008], ["ADC1_SMPR2", 0x40012010], ["ADC1_SQR3", 0x40012034], ["ADC1_DR", 0x4001204c]]],
    ["USART2", [["USART2_SR", 0x40004400], ["USART2_DR", 0x40004404], ["USART2_BRR", 0x40004408], ["USART2_CR1", 0x4000440c], ["USART2_CR3", 0x40004414]]],
    ["I2C1", [["I2C1_CR1", 0x40005400], ["I2C1_CR2", 0x40005404], ["I2C1_DR", 0x40005410], ["I2C1_SR1", 0x40005414], ["I2C1_SR2", 0x40005418], ["I2C1_CCR", 0x4000541c], ["I2C1_TRISE", 0x40005420]]],
    ["SPI1", [["SPI1_CR1", 0x40013000], ["SPI1_SR", 0x40013008], ["SPI1_DR", 0x4001300c]]],
    ["DMA1", [["DMA1_HISR", 0x40026004], ["DMA1_HIFCR", 0x4002600c], ["DMA1_S6CR", 0x400260a0], ["DMA1_S6NDTR", 0x400260a4], ["DMA1_S6PAR", 0x400260a8], ["DMA1_S6M0AR", 0x400260ac]]],
    ["Watchdog", [["IWDG_KR", 0x40003000], ["IWDG_PR", 0x40003004], ["IWDG_RLR", 0x40003008]]],
    ["CAN1", [["CAN1_MCR", 0x40006400], ["CAN1_MSR", 0x40006404], ["CAN1_RF0R", 0x4000640c], ["CAN1_BTR", 0x4000641c], ["CAN1_TI0R", 0x40006580], ["CAN1_TDT0R", 0x40006584], ["CAN1_TDL0R", 0x40006588],
        ["CAN1_RI0R", 0x400065b0], ["CAN1_RDL0R", 0x400065b8], ["CAN1_FMR", 0x40006600], ["CAN1_FS1R", 0x4000660c], ["CAN1_FA1R", 0x4000661c], ["CAN1_F0R1", 0x40006640], ["CAN1_F0R2", 0x40006644]]],
];

const header = [
    "#ifndef F446_H",
    "#define F446_H",
    "#include <stdint.h>",
    "",
    "#define REG(address) (*(volatile uint32_t *)(address))",
    ...REGISTERS.flatMap(([group, list]) => ["", `// ${group}`, ...list.map(([name, at]) => `#define ${name.padEnd(16)} REG(0x${at.toString(16).toUpperCase().padStart(8, "0")}u)`)]),
    "",
    "#endif",
];

module.exports = { video, code, lesson, header, REGISTERS };
