import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { classes } from '@Utils/index';
import { findChatPlayerArea } from '@Utils/chatVisibility';
import styles from './style.module.less';

type Props = {
    fontSize: number;
    visible: boolean;
    onToggle: () => void;
    side: 'left' | 'right';
    corner?: number;
    onCycle?: () => void;
    children: ReactNode;
};

type Placement = { mode: 'above' | 'below' | 'beside' | 'inside'; top: number };

const ChatVisibilityToggle = ({ fontSize, visible, onToggle, side, corner, onCycle, children }: Props) => {
    const areaRef = useRef<HTMLDivElement | null>(null);
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const hideTimer = useRef<number | null>(null);
    const isControlVisibleRef = useRef(false);
    const [isControlVisible, setIsControlVisible] = useState(false);
    const [placement, setPlacement] = useState<Placement>({ mode: 'above', top: 0 });
    const buttonSize = Math.max(24, Math.round(fontSize * 1.8));
    const iconSize = Math.max(16, Math.round(fontSize * 1.2));

    // 버튼이 채팅을 가리거나 플레이어(없으면 화면) 밖으로 잘리지 않도록 남는 공간을 재서 놓을 곳을 정한다.
    // 위 → 아래 → 채팅 옆 순서로 들어갈 자리를 찾고, 어디에도 없을 때만 채팅 위에 겹쳐 놓는다.
    const measurePlacement = useCallback(() => {
        const area = areaRef.current;
        if (!area) return;
        const rect = area.getBoundingClientRect();
        const player = findChatPlayerArea();
        const bounds = player?.contains(area)
            ? player.getBoundingClientRect()
            : { top: 0, bottom: window.innerHeight, left: 0, right: window.innerWidth };
        const needHeight = buttonSize + 2;
        const needWidth = buttonSize * 2 + 8;
        const spaceSide = side === 'left' ? bounds.right - rect.right : rect.left - bounds.left;
        const visibleTop = Math.max(bounds.top, rect.top) - rect.top + 4;
        const top = Math.max(0, Math.min(visibleTop, bounds.bottom - rect.top - buttonSize - 4));

        const mode: Placement['mode'] =
            rect.top - bounds.top >= needHeight
                ? 'above'
                : bounds.bottom - rect.bottom >= needHeight
                  ? 'below'
                  : spaceSide >= needWidth
                    ? 'beside'
                    : 'inside';
        const nextTop = mode === 'beside' || mode === 'inside' ? top : 0;
        setPlacement((prev) => (prev.mode === mode && prev.top === nextTop ? prev : { mode, top: nextTop }));
    }, [buttonSize, side]);

    const getButtonStyle = (index: number) => {
        const offset = index * (buttonSize + 4);
        const vertical =
            placement.mode === 'above'
                ? { top: -(buttonSize + 2) }
                : placement.mode === 'below'
                  ? { bottom: -(buttonSize + 2) }
                  : { top: placement.top };
        return {
            width: buttonSize,
            height: buttonSize,
            ...vertical,
            [side]: placement.mode === 'beside' ? `calc(100% + ${offset + 4}px)` : offset,
            pointerEvents: isControlVisible ? ('auto' as const) : ('none' as const),
        };
    };

    const showControl = useCallback(() => {
        if (hideTimer.current !== null) {
            clearTimeout(hideTimer.current);
            hideTimer.current = null;
        }
        measurePlacement();
        isControlVisibleRef.current = true;
        setIsControlVisible(true);
    }, [measurePlacement]);

    const hideControlLater = useCallback(() => {
        if (hideTimer.current !== null) return;
        hideTimer.current = window.setTimeout(() => {
            hideTimer.current = null;
            isControlVisibleRef.current = false;
            setIsControlVisible(false);
        }, 2000);
    }, []);

    useEffect(() => {
        const containsPoint = (element: Element | null, x: number, y: number) => {
            if (!element) return false;
            const rect = element.getBoundingClientRect();
            return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
        };

        const handleMouseMove = (event: MouseEvent) => {
            if (
                containsPoint(areaRef.current, event.clientX, event.clientY) ||
                containsPoint(buttonRef.current, event.clientX, event.clientY)
            ) {
                showControl();
            } else if (isControlVisible) {
                hideControlLater();
            }
        };

        // 버튼이 보이는 동안 새 채팅으로 채팅 영역 크기가 바뀌면 자리를 다시 잡는다.
        const resizeObserver = new ResizeObserver(() => {
            if (isControlVisibleRef.current) measurePlacement();
        });
        if (areaRef.current) resizeObserver.observe(areaRef.current);

        document.addEventListener('mousemove', handleMouseMove);
        return () => {
            resizeObserver.disconnect();
            document.removeEventListener('mousemove', handleMouseMove);
            if (hideTimer.current !== null) clearTimeout(hideTimer.current);
        };
    }, [hideControlLater, isControlVisible, measurePlacement, showControl]);

    return (
        <div
            ref={areaRef}
            className={styles.ChatArea}
            data-chat-visibility-area
            style={{ pointerEvents: visible ? 'auto' : 'none' }}
            onMouseEnter={showControl}
            onMouseLeave={hideControlLater}>
            <div
                className={styles.Messages}
                data-chat-messages
                style={{ visibility: visible ? 'visible' : 'hidden' }}
                aria-hidden={!visible}>
                {children}
            </div>
            <button
                ref={buttonRef}
                type="button"
                data-chat-visibility-toggle
                className={classes(
                    styles.Toggle,
                    isControlVisible ? styles.Visible : false,
                    side === 'left' ? styles.Left : styles.Right,
                )}
                style={getButtonStyle(0)}
                aria-label={visible ? '채팅 숨기기' : '채팅 표시'}
                aria-pressed={visible}
                title={visible ? '채팅 숨기기' : '채팅 표시'}
                onMouseEnter={showControl}
                onMouseLeave={hideControlLater}
                onMouseDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    showControl();
                    onToggle();
                }}>
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ width: iconSize, height: iconSize }}>
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
                    {visible ? <circle cx="12" cy="12" r="3" /> : <path d="m3 3 18 18" />}
                </svg>
            </button>
            {onCycle && (
                <button
                    type="button"
                    data-chat-position-cycle
                    className={classes(
                        styles.Toggle,
                        isControlVisible ? styles.Visible : false,
                        side === 'left' ? styles.Left : styles.Right,
                    )}
                    style={getButtonStyle(1)}
                    aria-label="채팅 위치 변경"
                    title="채팅 위치 변경"
                    onMouseEnter={showControl}
                    onMouseLeave={hideControlLater}
                    onMouseDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        showControl();
                        onCycle();
                        requestAnimationFrame(measurePlacement);
                    }}>
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        style={{ width: iconSize, height: iconSize }}>
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <rect
                            x={corner === 1 || corner === 2 ? 13 : 5}
                            y={(corner ?? 0) >= 2 ? 13 : 5}
                            width="6"
                            height="6"
                            fill="currentColor"
                        />
                    </svg>
                </button>
            )}
        </div>
    );
};

export default ChatVisibilityToggle;
