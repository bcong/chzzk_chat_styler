import { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import styles from './style.module.less';
import { useMainStore } from '@Stores/index';
import { observer } from 'mobx-react-lite';
import { classes, getChatLineStyle } from '@Utils/index';
import { findChatPlayerArea, shouldFloatChat, shouldRenderChat } from '@Utils/chatVisibility';
import ChatVisibilityToggle from '@Components/ChatVisibilityToggle';

type Props = {
    isFullscreen: boolean;
    isPageVisible: boolean;
};

// 좌상단 → 우상단 → 우하단 → 좌하단 (frame_chat_position 값)
const FRAME_CORNER_ORDER = [0, 2, 3, 1];

const FrameChat = observer(({ isFullscreen, isPageVisible }: Props) => {
    const mainStore = useMainStore();
    const [playerSizeDiv, setPlayerSizeDiv] = useState<Element | null>(null);
    const hasSeenPlayer = useRef(false);
    const [visibility, setVisibility] = useState({ normal: true, fullscreen: true });
    const frameChatPosition = mainStore.setting.get('frame_chat_position');
    const frameRandomUsername = mainStore.setting.get('frame_random_username');
    const frameViewCount = mainStore.setting.get('frame_view_count');
    const frameChatOpacity = mainStore.setting.get('frame_chat_opacity');
    const frameBackgroundOpacity = mainStore.setting.get('frame_background_opacity');
    const frameBackgroundArea = mainStore.setting.get('frame_background_area');
    const frameChatBackground = mainStore.setting.get('frame_chat_background');
    const frameViewWidth = mainStore.setting.get('frame_view_width');
    const frameSortChatMessages = mainStore.setting.get('frame_sort_chat_messages');
    const frameFontSize = mainStore.setting.get('frame_font_size');
    const frameBackground = mainStore.setting.get('frame_background');
    const frameOffsetX = mainStore.setting.get('frame_offset_x');
    const frameOffsetY = mainStore.setting.get('frame_offset_y');
    const id = 'chatStylerFrameChat';
    const showNicknames = mainStore.setting.get('show_nicknames');
    const mode = isFullscreen ? 'fullscreen' : 'normal';
    const isChatVisible = visibility[mode];

    useEffect(() => {
        const find = () => {
            const player = findChatPlayerArea();
            if (player) {
                setPlayerSizeDiv(player);
            } else {
                setPlayerSizeDiv((prev) => (prev && !prev.isConnected ? null : prev));
            }
        };

        find();
        const timer = setInterval(find, 1000);
        return () => clearInterval(timer);
    }, [window.location.href]);

    useEffect(() => {
        if (playerSizeDiv) hasSeenPlayer.current = true;
    }, [playerSizeDiv]);

    const chatsElem = mainStore.chats.slice(-frameViewCount).map(({ id, username, contentArray, color }) => {
        const background = frameChatBackground ? `rgba(0, 0, 0, ${frameChatOpacity}%)` : '';
        const fontSize = `${frameFontSize}px`;
        const lineStyle = getChatLineStyle(Number(frameFontSize));

        const userNameElem = (
            <div className={styles.Username}>
                <p
                    style={{
                        color: frameRandomUsername ? color : '#9dd9a5',
                        fontSize: fontSize,
                    }}>
                    {username}
                </p>
            </div>
        );

        const messageContent = contentArray.map((content, index) => {
            if (content.type === 'image') {
                return <img key={index} src={content.content} style={lineStyle.emoji} />;
            } else {
                return (
                    <p style={{ fontSize: fontSize }} key={index}>
                        {content.content}
                    </p>
                );
            }
        });

        const messageElem = (
            <div className={styles.Message}>
                <p
                    style={{
                        fontSize: fontSize,
                    }}>
                    {messageContent}
                </p>
            </div>
        );

        return (
            <div
                key={id}
                className={classes(
                    styles.Chat,
                    frameChatBackground ? styles.Background : false,
                    frameSortChatMessages ? styles.Sorted : false,
                )}
                style={{
                    width: `${frameViewWidth}px`,
                }}>
                <div
                    className={styles.MessageContainer}
                    style={{
                        background: background,
                        ...lineStyle.line,
                    }}>
                    {showNicknames && userNameElem}
                    {messageElem}
                </div>
            </div>
        );
    });

    let frameChatPositionCls = '',
        frameChatDegree;
    switch (frameChatPosition) {
        case 0:
            frameChatPositionCls = styles.LeftTop;
            frameChatDegree = 180;
            break;
        case 1:
            frameChatPositionCls = styles.LeftBottom;
            frameChatDegree = 0;
            break;
        case 2:
            frameChatPositionCls = styles.RightTop;
            frameChatDegree = 180;
            break;
        case 3:
            frameChatPositionCls = styles.RightBottom;
            frameChatDegree = 0;
            break;
    }

    const chatBackgroundStyle = `linear-gradient(${frameChatDegree}deg, rgba(0, 0, 0, ${frameBackgroundOpacity}%) ${frameBackgroundArea}%, rgba(0, 0, 0, 0) 100%)`;
    if (!shouldRenderChat(!!playerSizeDiv, hasSeenPlayer.current)) return null;

    const isFloating = shouldFloatChat(!!playerSizeDiv);
    const portalTarget = playerSizeDiv && !isFloating ? playerSizeDiv : document.body;

    return ReactDOM.createPortal(
        <div
            className={classes(styles.FrameChat, frameChatPositionCls)}
            id={id}
            style={{
                background: frameBackground && isChatVisible ? chatBackgroundStyle : '',
                position: isFloating ? 'fixed' : undefined,
                zIndex: isFloating ? 13000 : undefined,
                visibility: isPageVisible ? 'visible' : 'hidden',
                pointerEvents: isChatVisible ? 'auto' : 'none',
                paddingLeft: `${frameOffsetX}px`,
                paddingRight: `${frameOffsetX}px`,
                paddingTop: `${frameOffsetY}px`,
                paddingBottom: `${frameOffsetY}px`,
            }}>
            <ChatVisibilityToggle
                fontSize={Number(frameFontSize)}
                side={frameChatPosition === 2 || frameChatPosition === 3 ? 'right' : 'left'}
                below={frameChatPosition === 0 || frameChatPosition === 2}
                corner={FRAME_CORNER_ORDER.indexOf(Number(frameChatPosition))}
                onCycle={() =>
                    mainStore.setSetting(
                        'frame_chat_position',
                        FRAME_CORNER_ORDER[(FRAME_CORNER_ORDER.indexOf(Number(frameChatPosition)) + 1) % 4],
                        true,
                    )
                }
                visible={isChatVisible}
                onToggle={() =>
                    setVisibility((current) => ({
                        ...current,
                        [mode]: !current[mode],
                    }))
                }>
                {chatsElem}
            </ChatVisibilityToggle>
        </div>,
        portalTarget,
    );
});

export default FrameChat;
