import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// vitest 未开 globals，RTL 不会自动注册 afterEach cleanup，需手动清理
afterEach(() => cleanup());
