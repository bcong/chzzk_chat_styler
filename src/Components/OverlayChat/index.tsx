import { observer } from 'mobx-react-lite';
import styles from './style.module.less';
import { useMainStore } from '@Stores/index';
import { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { classes } from '@Utils/index';
import { findChatPlayerArea, getOverlayChatSide } from '@Utils/chatVisibility';
import ChatVisibilityToggle from '@Components/ChatVisibilityToggle';

type Props = {
    isFullscreen: boolean;
    isPageVisible: boolean;
};

const OverlayChat = observer(({ isFullscreen, isPageVisible }: Props) => {
    const mainStore = useMainStore();
    const chatRef = useRef<HTMLDivElement | null>(null);
    const [playerArea, setPlayerArea] = useState<Element | null>(() => findChatPlayerArea());
    const [visibility, setVisibility] = useState({ normal: true, fullscreen: true });
    const [isView, IsView] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [initialPosition, setInitialPosition] = useState({ x: 0, y: 0 });
    // 0: 좌상단, 1: 우상단, 2: 우하단, 3: 좌하단, null: 직접 이동
    const [corner, setCorner] = useState<number | null>(null);
    const [position, setPosition] = useState({ left: 0, top: 0 });

    const overlayViewCount = mainStore.setting.get('overlay_view_count');
    const overlayViewOpacity = mainStore.setting.get('overlay_chat_opacity');
    const overlayBackgroundOpacity = mainStore.setting.get('overlay_background_opacity');
    const overlayRandomUsername = mainStore.setting.get('overlay_random_username');
    const overlayViewWidth = mainStore.setting.get('overlay_view_width');
    const overlaySortChatMessages = mainStore.setting.get('overlay_sort_chat_messages');
    const overlayFontSize = mainStore.setting.get('overlay_font_size');
    const overlayChatBackground = mainStore.setting.get('overlay_chat_background');
    const overlayBackground = mainStore.setting.get('overlay_background');
    const overlayBackgroundArea = mainStore.setting.get('overlay_background_area');
    const showNicknames = mainStore.setting.get('show_nicknames');
    const mode = isFullscreen ? 'fullscreen' : 'normal';
    const isChatVisible = visibility[mode];

    useEffect(() => {
        const find = () => setPlayerArea(findChatPlayerArea());
        const timer = setInterval(find, 250);
        return () => clearInterval(timer);
    }, []);

    const setChatPosition = (left: number, top: number) => {
        if (!chatRef.current) return;
        const area = playerArea?.getBoundingClientRect();
        chatRef.current.style.left = `${left - (area?.left ?? 0)}px`;
        chatRef.current.style.top = `${top - (area?.top ?? 0)}px`;
    };

    useEffect(() => {
        const find = () => setPlayerArea(findChatPlayerArea());
        find();
        const timer = setInterval(find, 500);
        return () => clearInterval(timer);
    }, []);

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!chatRef.current) return;
        let start = position;
        if (corner !== null) {
            const rect = chatRef.current.getBoundingClientRect();
            start = { left: rect.left, top: rect.top };
            setPosition(start);
            setCorner(null);
        }
        setIsDragging(true);
        setInitialPosition({
            x: e.clientX,
            y: e.clientY,
        });
        setOffset({
            x: start.left,
            y: start.top,
        });
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (!isDragging || !chatRef.current) return;
        const currentX = e.clientX - initialPosition.x;
        const currentY = e.clientY - initialPosition.y;

        const newLeft = offset.x + currentX;
        const newTop = offset.y + currentY;

        setPosition({ left: newLeft, top: newTop });
        setChatPosition(newLeft, newTop);
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        mainStore.setSetting('overlay_x', position.left, true);
        mainStore.setSetting('overlay_y', position.top, true);
    };

    useEffect(() => {
        if (isDragging) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        } else {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [position, isDragging]);

    useEffect(() => {
        const handleResize = () => {
            if (!chatRef.current) return;

            const rect = chatRef.current.getBoundingClientRect();
            const windowWidth = window.innerWidth;
            const windowHeight = window.innerHeight;

            let newLeft = position.left;
            let newTop = position.top;

            if (rect.left < 0 || rect.right > windowWidth) {
                if (rect.left < 0) newLeft = 0;
                if (rect.right > windowWidth) newLeft = windowWidth - rect.width;
            }

            if (rect.top < 0 || rect.bottom > windowHeight) {
                if (rect.top < 0) newTop = 0;
                if (rect.bottom > windowHeight) newTop = windowHeight - rect.height;
            }

            setPosition({ left: newLeft, top: newTop });
            setChatPosition(newLeft, newTop);

            mainStore.setSetting('overlay_x', newLeft, true);
            mainStore.setSetting('overlay_y', newTop, true);
        };

        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, [position]);

    useEffect(() => {
        if (!chatRef.current) return;

        const left = mainStore.setting.get('overlay_x') || 0;
        const top = mainStore.setting.get('overlay_y') || 0;

        setPosition({ left, top });
        setChatPosition(left, top);
        IsView(true);
    }, []);

    const chatsElem = mainStore.chats.slice(-overlayViewCount).map(({ id, username, contentArray, color }) => {
        const background = overlayChatBackground ? `rgba(0, 0, 0, ${overlayViewOpacity}%)` : '';
        const fontSize = `${overlayFontSize}px`;

        const userNameElem = (
            <div className={styles.Username}>
                <p
                    style={{
                        color: overlayRandomUsername ? color : '#9dd9a5',
                        fontSize: fontSize,
                    }}>
                    {username}
                </p>
            </div>
        );

        const messageContent = contentArray.map((content, index) => {
            if (content.type === 'image') {
                return <img key={index} src={content.content} style={{ width: fontSize, height: fontSize }} />;
            } else {
                return (
                    <p style={{ fontSize: fontSize }} key={index}>
                        {content.content}
                    </p>
                );
            }
        });

        const messageElem = <div className={styles.Message}>{messageContent}</div>;

        return (
            <div
                key={id}
                className={classes(
                    styles.Chat,
                    overlayChatBackground ? styles.Background : false,
                    overlaySortChatMessages ? styles.Sorted : false,
                    toggleSide === 'right' ? styles.AlignRight : false,
                )}
                style={{
                    width: `${overlayViewWidth}px`,
                }}>
                <div
                    className={styles.MessageContainer}
                    style={{
                        background: background,
                    }}>
                    {showNicknames && userNameElem}
                    {messageElem}
                </div>
            </div>
        );
    });

    const chatBackgroundStyle = `linear-gradient(0deg, rgba(0, 0, 0, ${overlayBackgroundOpacity}%) ${overlayBackgroundArea}%, rgba(0, 0, 0, 0) 100%)`;
    const area = playerArea?.getBoundingClientRect();
    const overlayRect = chatRef.current?.getBoundingClientRect();
    const toggleSide =
        corner !== null
            ? corner === 1 || corner === 2
                ? 'right'
                : 'left'
            : getOverlayChatSide(
                  overlayRect?.left ?? position.left,
                  overlayRect?.width ?? Number(overlayViewWidth),
                  window.innerWidth,
              );
    const anchorStyle =
        corner === null
            ? {
                  left: `${position.left - (area?.left ?? 0)}px`,
                  top: `${position.top - (area?.top ?? 0)}px`,
                  right: 'auto',
                  bottom: 'auto',
              }
            : {
                  left: corner === 0 || corner === 3 ? 0 : 'auto',
                  right: corner === 1 || corner === 2 ? 0 : 'auto',
                  top: corner <= 1 ? 0 : 'auto',
                  bottom: corner >= 2 ? 0 : 'auto',
              };

    return ReactDOM.createPortal(
        <div
            ref={chatRef}
            className={classes(styles.OverlayChat, isView ? styles.View : false)}
            id="chatStylerOverlayChat"
            onMouseDown={handleMouseDown}
            style={{
                position: playerArea ? 'absolute' : 'fixed',
                ...anchorStyle,
                visibility: isPageVisible ? 'visible' : 'hidden',
                background: overlayBackground && isChatVisible ? chatBackgroundStyle : '',
                zIndex: playerArea ? 1 : 13000,
                pointerEvents: isChatVisible ? 'auto' : 'none',
            }}>
            <ChatVisibilityToggle
                fontSize={Number(overlayFontSize)}
                side={toggleSide}
                corner={corner ?? -1}
                below={corner !== null ? corner <= 1 : (overlayRect?.top ?? position.top) < 40}
                onCycle={() => setCorner((current) => ((current ?? -1) + 1) % 4)}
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
        playerArea ?? document.body,
    );
});

export default OverlayChat;
