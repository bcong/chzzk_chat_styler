import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { classes } from '@Utils/index';
import styles from './style.module.less';

type Props = {
    fontSize: number;
    visible: boolean;
    onToggle: () => void;
    side: 'left' | 'right';
    corner?: number;
    below?: boolean;
    onCycle?: () => void;
    children: ReactNode;
};

const ChatVisibilityToggle = ({ fontSize, visible, onToggle, side, corner, below, onCycle, children }: Props) => {
    const areaRef = useRef<HTMLDivElement | null>(null);
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const hideTimer = useRef<number | null>(null);
    const [isControlVisible, setIsControlVisible] = useState(false);
    const buttonSize = Math.max(24, Math.round(fontSize * 1.8));
    const iconSize = Math.max(16, Math.round(fontSize * 1.2));

    const showControl = useCallback(() => {
        if (hideTimer.current !== null) {
            clearTimeout(hideTimer.current);
            hideTimer.current = null;
        }
        setIsControlVisible(true);
    }, []);

    const hideControlLater = useCallback(() => {
        if (hideTimer.current !== null) return;
        hideTimer.current = window.setTimeout(() => {
            hideTimer.current = null;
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

        document.addEventListener('mousemove', handleMouseMove);
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            if (hideTimer.current !== null) clearTimeout(hideTimer.current);
        };
    }, [hideControlLater, isControlVisible, showControl]);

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
                style={{
                    width: buttonSize,
                    height: buttonSize,
                    ...(below ? { bottom: -(buttonSize + 2) } : { top: -(buttonSize + 2) }),
                    pointerEvents: isControlVisible ? 'auto' : 'none',
                }}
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
                    style={{
                        width: buttonSize,
                        height: buttonSize,
                        ...(below ? { bottom: -(buttonSize + 2) } : { top: -(buttonSize + 2) }),
                        [side]: buttonSize + 4,
                        pointerEvents: isControlVisible ? 'auto' : 'none',
                    }}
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
