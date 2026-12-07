import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { providePrimeNG } from 'primeng/config';
import { EchoPreset } from '@jax-data-science/themes';
import { JAX_ONTOLOGY_API_ROOT, JaxOntologyService, OntologyService } from '@jax-data-science/api-clients';
import { MAT_TABS_CONFIG } from '@angular/material/tabs';

import { AppComponent } from './app/app.component';
import { appRoutes } from './app/app.routes';
import { environment } from './environments/environment';
import { definePreset } from '@primeuix/themes';
if (environment.production) {
  enableProdMode();
}
 const HpoTheme = definePreset(EchoPreset, {
    semantic: {
      primary: {
        50: '{cyan.50}',
        100: '{cyan.100}',
        200: '{cyan.200}',
        300: '{cyan.300}',
        400: '{cyan.400}',
        500: '{cyan.500}',
        600: '{cyan.600}',
        700: '{cyan.700}',
        800: '{cyan.800}',
        900: '{cyan.900}',
      },
      colorScheme: {
        light: {
          // Figma inputtext/disabled/color. The preset ships #636363, which is
          // the card-subtitle/muted value and reads as active copy.
          formField: {
            disabledColor: '#808080'
          },
          surface: {
            0: '#ffffff',
            50: '{grey.100}',
            100: '{grey.200}',
            200: '{grey.300}',
            300: '{grey.300}',
            400: '{grey.500}',
            500: '{grey.700}',
            600: '{grey.800}',
            700: '{grey.900}',
            800: '{grey.900}',
            900: '{grey.1000}',
            950: '{grey.1000}'
          }
        },
        dark: {
          surface: {
            0: '#ffffff',
            50: '{slate.50}',
            100: '{slate.100}',
            200: '{slate.200}',
            300: '{slate.300}',
            400: '{slate.400}',
            500: '{slate.500}',
            600: '{slate.600}',
            700: '{slate.700}',
            800: '{slate.800}',
            900: '{slate.900}',
            950: '{slate.950}'
          }
        }
      },
    },
    components: {
      // Entity page association tables (AssociationsTableBlockComponent) -
      // the only p-table consumer in the app today. Figma: _datatable-header-cell.
      datatable: {
        // Colour tokens must sit under colorScheme.light - at the component
        // root they are silently ignored (as menubar/message below already do).
        colorScheme: {
          light: {
            headerCell: {
              background: '{teal.300}',
              borderColor: '{grey.300}',
              color: '{grey.900}'
            }
          }
        },
        headerCell: {
          padding: '12px'
        }
      },
      menubar: {
        colorScheme: {
          light: {
            root: {
              background: '{teal.400}',
              color: '#000000'
            },
            item: {
              color: '#000000'
            }
          }
        }
      },
      message: {
        colorScheme: {
          light: {
            info: {
              background: '{teal.50}',
              borderColor: '{teal.300}',
              color: '{teal.700}'
            }
          }
        }
      },
      button: {
         colorScheme: {
          light: {
            link: {
              color: '{primary.700}',
            },
            // Figma button/outlined/*: border and label share one colour. The
            // preset tints the border, which reads as a disabled control.
            outlined: {
              primary: {
                borderColor: '#0177b2',
                color: '#0177b2'
              },
              warn: {
                borderColor: '#bc4702',
                color: '#bc4702'
              }
            }
          }
        }
      },
      popover: {
        root: {
          borderRadius: '0.5rem',
          shadow: '0 8px 24px rgb(18 32 36 / 0.18)',
          gutter: '8px'
        },
        content: {
          padding: '0'
        }
      },
      select: {
        option: {
          focusBackground: '{primary.50}'
        }
      },
      tabs: {
        tablist: {
          background: 'white',
          // Without this the only line under the tabs is each tab's own bottom border,
          // so it stopped at the last tab instead of running the width of the panel.
          borderWidth: '0 0 1px 0',
          borderColor: '#D9D9D9',
        },
        tabpanel: {
          // PrimeNG applies this to .p-tabpanels, the container. Zero the sides so panel
          // content lines up with the tablist border and the heading above it; keep the
          // top gap between the border and the first row of content.
          padding: '0.875rem 0 0 0',
        },
        tab: {
          borderWidth: '0 0 1px 0',
          color: '#636363',
          activeColor: '{primary.700}',
          borderColor: '#D9D9D9',
          hoverBorderColor: '#D9D9D9',
          activeBorderColor: '{primary.700}',
        },
        colorScheme: {
          light: {
            tab: {
              background: 'rgba(0, 0, 0, 0)',
              hoverBackground: '{primary.50}'
            }
          }
        }
      }
    }
  });
bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(appRoutes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideHttpClient(withInterceptorsFromDi()),
    provideAnimations(),
    providePrimeNG({
      theme: {
        preset: HpoTheme,
        options: {
          darkModeSelector: '.dark-mode'
        }
      }
    }),
    { provide: MAT_TABS_CONFIG, useValue: { animationDuration: '0ms' } },
    { provide: JAX_ONTOLOGY_API_ROOT, useValue: environment.ONTOLOGY_API_ROOT },
    { provide: OntologyService, useExisting: JaxOntologyService },
  ]
}).catch(err => console.error(err));
