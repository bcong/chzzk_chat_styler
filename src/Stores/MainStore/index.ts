import { I_CHAT, I_INIT_SETTING, T_SETTING } from '@Types/index';
import { makeObservable, observable, action, computed } from 'mobx';

export default class MainStore {
    private _initSetting: I_INIT_SETTING[] = [
        {
            key: 'chat_style',
            value: 0,
        },
        {
            key: 'enable',
            value: true,
        },
        {
            key: 'fullscreen_only_chat',
            value: false,
        },
        {
            key: 'overlay_view_count',
            value: 10,
        },
        {
            key: 'show_nicknames',
            value: true,
        },

        // 오버레이
        {
            key: 'overlay_background_opacity',
            value: 0,
        },
        {
            key: 'overlay_chat_opacity',
            value: 50,
        },
        {
            key: 'overlay_background_area',
            value: 0,
        },
        {
            key: 'overlay_random_username',
            value: true,
        },
        {
            key: 'overlay_view_width',
            value: 500,
        },
        {
            key: 'overlay_sort_chat_messages',
            value: false,
        },
        {
            key: 'overlay_font_size',
            value: 14,
        },
        {
            key: 'overlay_chat_background',
            value: true,
        },
        {
            key: 'overlay_background',
            value: false,
        },

        // 프레임
        {
            key: 'frame_chat_position',
            value: 1,
        },
        {
            key: 'frame_random_username',
            value: true,
        },
        {
            key: 'frame_chat_background',
            value: true,
        },
        {
            key: 'frame_view_count',
            value: 3,
        },
        {
            key: 'frame_chat_opacity',
            value: 50,
        },
        {
            key: 'frame_background_opacity',
            value: 70,
        },
        {
            key: 'frame_background_area',
            value: 0,
        },
        {
            key: 'frame_view_width',
            value: 500,
        },
        {
            key: 'frame_sort_chat_messages',
            value: false,
        },
        {
            key: 'frame_font_size',
            value: 14,
        },
        {
            key: 'frame_background',
            value: false,
        },
        {
            key: 'frame_offset_x',
            value: 14,
        },
        {
            key: 'frame_offset_y',
            value: 14,
        },
    ];

    @observable
    private _setting = new Map();

    @observable
    private _chats: I_CHAT[] = [];

    @observable
    private _maxChats = 20;

    @observable
    private _chatId = 0;

    constructor() {
        makeObservable(this);
        this.init();
    }

    @action
    init = () => {
        for (const setting of this.initSetting) {
            this.setting.set(setting.key, setting.value);
        }
    };

    @action
    setSetting = (key: T_SETTING, value: unknown, save: boolean) => {
        this.setting.set(key, value);
        save && GM_setValue(key, value);
    };

    @action
    addChat = (chat: I_CHAT) => {
        this.addChats([chat]);
    };

    // 여러 채팅을 한 번의 갱신으로 반영해 채팅 폭주 시 렌더 횟수를 줄인다.
    @action
    addChats = (chats: I_CHAT[]) => {
        if (!chats.length) return;
        this.chats.push(...chats.slice(-this.maxChats));

        const overflow = this.chats.length - (this.maxChats - 1);
        if (overflow > 0) this.chats.splice(0, overflow);

        this._chatId += chats.length;
    };

    @action
    lastChat = () => {
        return this.chats[this.chats.length - 1];
    };

    @computed
    get initSetting() {
        return this._initSetting;
    }

    @computed
    get setting() {
        return this._setting;
    }

    @computed
    get chats() {
        return this._chats;
    }

    @computed
    get maxChats() {
        return this._maxChats;
    }

    @computed
    get chatId() {
        return this._chatId;
    }
}
