import 'zone.js/testing';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting
} from '@angular/platform-browser-dynamic/testing';

declare const require: {
  context(
    path: string,
    deep?: boolean,
    filter?: RegExp
  ): {
    <T>(id: string): T;
    keys(): string[];
  };
};

getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting()
);

if (typeof require !== 'undefined' && require.context) {
  const context = require.context('./', true, /\.spec\.ts$/);
  context.keys().forEach(context);
} else {
  const specs = import.meta.glob('./**/*.spec.ts', { eager: true });
  Object.keys(specs).forEach((path) => void specs[path]);
}
