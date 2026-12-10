import {
  DynamicModule,
  Module,
  type ModuleMetadata,
  type FactoryProvider,
} from '@nestjs/common';
import { TraceService } from './trace.service';
import { DecoratorInjector } from './decorator.injector';
import { Injector } from './injector.interface';
import { Constants } from './constants';
import { DatadogTraceModuleOptions } from './datadog-trace-module-options.interface';

export interface DatadogTraceAsyncModuleOptions extends Pick<
  ModuleMetadata,
  'imports'
> {
  useFactory: (
    ...args: any[]
  ) => Promise<DatadogTraceModuleOptions> | DatadogTraceModuleOptions;
  inject?: FactoryProvider['inject'];
}
const DATADOG_TRACE_MODULE_PARAMS = Symbol('DATADOG_TRACE_MODULE_PARAMS');

@Module({})
export class DatadogTraceModule {
  static forRoot(options: DatadogTraceModuleOptions = {}): DynamicModule {
    return {
      global: true,
      module: DatadogTraceModule,
      providers: [
        TraceService,
        DecoratorInjector,
        {
          provide: Constants.TRACE_INJECTORS,
          useFactory: async (...injectors: Injector[]) => {
            for await (const injector of injectors) {
              if (injector.inject) await injector.inject(options);
            }
          },
          inject: [DecoratorInjector],
        },
      ],
      exports: [TraceService],
    };
  }

  static forRootAsync(options: DatadogTraceAsyncModuleOptions): DynamicModule {
    return {
      global: true,
      module: DatadogTraceModule,
      imports: options.imports ?? [],
      providers: [
        TraceService,
        DecoratorInjector,
        {
          provide: DATADOG_TRACE_MODULE_PARAMS,
          inject: options.inject ?? [],
          useFactory: options.useFactory,
        },
        {
          provide: Constants.TRACE_INJECTORS,
          inject: [DATADOG_TRACE_MODULE_PARAMS, DecoratorInjector],
          useFactory: async (
            moduleOptions: DatadogTraceModuleOptions,
            ...injectors: Injector[]
          ) => {
            for await (const injector of injectors) {
              if (injector.inject) await injector.inject(moduleOptions);
            }
          },
        },
      ],
      exports: [TraceService],
    };
  }
}
