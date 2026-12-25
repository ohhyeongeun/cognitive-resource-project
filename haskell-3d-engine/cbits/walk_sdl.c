#define SDL_MAIN_HANDLED
#include <SDL.h>

static SDL_Window *win;
static SDL_Renderer *renderer;
static SDL_Texture *frame;

void walk_close(void) {
    if (frame) SDL_DestroyTexture(frame);
    if (renderer) SDL_DestroyRenderer(renderer);
    if (win) SDL_DestroyWindow(win);
    frame = NULL; renderer = NULL; win = NULL;
    SDL_Quit();
}

int walk_open(int width, int height, int smoke) {
    SDL_SetMainReady();
    if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_TIMER) < 0) return -1;
    SDL_SetHint(SDL_HINT_RENDER_SCALE_QUALITY, "nearest");
    win = SDL_CreateWindow("Haskell3D | WASD / mouse / Esc",
        SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED, width*3, height*3,
        (smoke ? SDL_WINDOW_HIDDEN : SDL_WINDOW_SHOWN) | SDL_WINDOW_RESIZABLE);
    if (!win) return -1;
    renderer = SDL_CreateRenderer(win, -1, SDL_RENDERER_ACCELERATED | SDL_RENDERER_PRESENTVSYNC);
    if (!renderer) renderer = SDL_CreateRenderer(win, -1, SDL_RENDERER_SOFTWARE);
    if (!renderer) return -1;
    if (SDL_RenderSetLogicalSize(renderer, width, height) < 0) return -1;
    frame = SDL_CreateTexture(renderer, SDL_PIXELFORMAT_RGB24, SDL_TEXTUREACCESS_STREAMING, width, height);
    if (!frame) return -1;
    if (!smoke) SDL_SetRelativeMouseMode(SDL_TRUE);
    return 0;
}

const char *walk_error(void) { return SDL_GetError(); }

int walk_poll(int *front, int *side, int *dx, int *dy) {
    SDL_Event ev;
    int quit = 0, captured = SDL_GetRelativeMouseMode();
    *dx = 0; *dy = 0;
    while (SDL_PollEvent(&ev)) {
        if (ev.type == SDL_QUIT) quit = 1;
        if (ev.type == SDL_WINDOWEVENT && ev.window.event == SDL_WINDOWEVENT_FOCUS_LOST) {
            SDL_SetRelativeMouseMode(SDL_FALSE);
            captured = 0; *dx = 0; *dy = 0;
        }
        if (ev.type == SDL_KEYDOWN && !ev.key.repeat && ev.key.keysym.sym == SDLK_ESCAPE) {
            if (!captured) quit = 1;
            SDL_SetRelativeMouseMode(SDL_FALSE);
            captured = 0; *dx = 0; *dy = 0;
        }
        if (ev.type == SDL_MOUSEBUTTONDOWN && !captured && ev.button.button == SDL_BUTTON_LEFT)
            captured = SDL_SetRelativeMouseMode(SDL_TRUE) == 0;
        if (ev.type == SDL_MOUSEMOTION && captured) {
            *dx += ev.motion.xrel;
            *dy += ev.motion.yrel;
        }
    }
    const Uint8 *key = SDL_GetKeyboardState(NULL);
    const int focus = (SDL_GetWindowFlags(win) & SDL_WINDOW_INPUT_FOCUS) != 0;
    *front = focus ? ((int)key[SDL_SCANCODE_W] - (int)key[SDL_SCANCODE_S]) : 0;
    *side = focus ? ((int)key[SDL_SCANCODE_D] - (int)key[SDL_SCANCODE_A]) : 0;
    if (focus) {
        *dx += 9 * ((int)key[SDL_SCANCODE_RIGHT] - (int)key[SDL_SCANCODE_LEFT]);
        *dy += 9 * ((int)key[SDL_SCANCODE_DOWN] - (int)key[SDL_SCANCODE_UP]);
    }
    return quit;
}

int walk_show(const void *data, int width, int height) {
    if (SDL_UpdateTexture(frame, NULL, data, 3*width) < 0) return -1;
    if (SDL_SetRenderDrawColor(renderer, 0, 0, 0, 255) < 0 || SDL_RenderClear(renderer) < 0 ||
        SDL_RenderCopy(renderer, frame, NULL, NULL) < 0) return -1;
    if (SDL_SetRenderDrawColor(renderer, 210, 230, 216, 255) < 0 ||
        SDL_RenderDrawLine(renderer, width/2-3, height/2, width/2+3, height/2) < 0 ||
        SDL_RenderDrawLine(renderer, width/2, height/2-3, width/2, height/2+3) < 0) return -1;
    SDL_RenderPresent(renderer);
    return 0;
}
