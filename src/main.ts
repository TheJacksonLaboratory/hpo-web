import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { providePrimeNG } from 'primeng/config';
import { EchoPreset } from '@jax-data-science/themes';
import { JAX_ONTOLOGY_API_ROOT, JaxOntologyService, OntologyService } from '@jax-data-science/api-clients';

import { AppComponent } from './app/app.component';
import { appRoutes } from './app/app.routes';
import { environment } from './environments/environment';
import { definePreset } from '@primeuix/themes';
if (environment.production) {
  enableProdMode();
}
 const HpoTheme = definePreset(EchoPreset, {
    semantic: {
      // Figma System Colors: keyboard focus ring, 2px with a 2px offset in the primary color.
      focusRing: {
        width: '2px',
        style: 'solid',
        color: '{primary.color}',
        offset: '2px'
      },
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
        // Figma System Colors (02 Tokens), light values. Every value is an Echo primitive.
        light: {
          primary: {
            color: '{primary.700}',
            contrastColor: '#ffffff',
            hoverColor: '{primary.800}',
            activeColor: '{primary.800}'
          },
          text: {
            color: '{grey.900}',
            hoverColor: '{grey.900}',
            // Secondary text (Echo text/detail), emitted as --p-text-detail.
            detail: '{grey.800}',
            mutedColor: '{grey.700}',
            hoverMutedColor: '{grey.800}'
          },
          content: {
            background: '#ffffff',
            hoverBackground: '{grey.200}',
            borderColor: '{grey.300}'
          },
          highlight: {
            background: '{cyan.50}',
            focusBackground: '{cyan.100}',
            color: '{primary.700}',
            focusColor: '{primary.800}'
          },
          focusRing: {
            shadow: 'none'
          },
          // Figma inputtext/disabled/color. The preset ships #636363, which is
          // the card-subtitle/muted value and reads as active copy.
          // Field borders and placeholders use the muted text color, {grey.700}.
          formField: {
            borderColor: '{grey.700}',
            disabledColor: '{grey.600}',
            placeholderColor: '{grey.700}'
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
            // Figma System Colors: table header uses the nav navy with white text.
            headerCell: {
              background: '{navy.800}',
              hoverBackground: '{navy.800}',
              borderColor: '{navy.800}',
              color: '#ffffff',
              hoverColor: '#ffffff'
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
            // Figma System Colors: the bar is Jnavy/800 with white text; hover is a
            // translucent white overlay. The collapsed menu panel uses the same navy.
            root: {
              background: '{navy.800}',
              color: '#ffffff'
            },
            item: {
              color: '#ffffff',
              focusBackground: 'rgba(255, 255, 255, 0.14)',
              focusColor: '#ffffff',
              activeBackground: 'rgba(255, 255, 255, 0.14)',
              activeColor: '#ffffff'
            },
            submenu: {
              background: '{navy.800}',
              borderColor: '{navy.800}'
            },
            mobileButton: {
              focusRing: {
                color: '{cyan.50}'
              }
            }
          }
        }
      },
      message: {
        colorScheme: {
          light: {
            // Echo toast/info: the home announcement banner.
            info: {
              background: '{teal.50}',
              borderColor: '{teal.600}',
              color: '{teal.700}',
              closeButton: {
                hoverBackground: '{teal.100}'
              }
            }
          }
        }
      },
      button: {
         colorScheme: {
          light: {
            link: {
              color: '{primary.color}',
              hoverColor: '{primary.hover.color}',
            },
            // Figma button/outlined/*: border and label share one colour. The
            // preset tints the border, which reads as a disabled control.
            outlined: {
              primary: {
                borderColor: '{primary.color}',
                color: '{primary.color}'
              },
              warn: {
                borderColor: '#bc4702',
                color: '#bc4702'
              }
            }
          }
        }
      },
      // Echo paginator: the current page is a filled slate circle.
      paginator: {
        colorScheme: {
          light: {
            navButton: {
              color: '{grey.800}',
              hoverColor: '{grey.800}',
              selectedBackground: '{slate.700}',
              selectedColor: '#ffffff'
            },
            currentPageReport: {
              color: '{grey.800}'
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
          background: '{content.background}',
          // Without this the only line under the tabs is each tab's own bottom border,
          // so it stopped at the last tab instead of running the width of the panel.
          borderWidth: '0 0 1px 0',
          borderColor: '{content.border.color}',
        },
        tabpanel: {
          // PrimeNG applies this to .p-tabpanels, the container. Zero the sides so panel
          // content lines up with the tablist border and the heading above it; keep the
          // top gap between the border and the first row of content.
          padding: '0.875rem 0 0 0',
        },
        tab: {
          borderWidth: '0 0 1px 0',
          color: '{text.muted.color}',
          activeColor: '{primary.color}',
          borderColor: '{content.border.color}',
          hoverBorderColor: '{content.border.color}',
          activeBorderColor: '{primary.color}',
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
    provideRouter(appRoutes, withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' })),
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
    { provide: JAX_ONTOLOGY_API_ROOT, useValue: environment.ONTOLOGY_API_ROOT },
    { provide: OntologyService, useExisting: JaxOntologyService },
  ]
}).catch(err => console.error(err));
