import type { ReactNode } from 'react';
import { modalOverlay, modalContent, h3 } from '../styles/ui';

interface ModalProps {
    title: string;
    onClose: () => void;
    children: ReactNode;
}

function Modal({ title, onClose, children }: ModalProps) {
    return (
        <div className={modalOverlay}>
            <div className={modalContent}>
                <div className="flex items-center justify-between gap-3 mb-4">
                    <h3 className={h3}>{title}</h3>
                    <button
                        type="button"
                        className="text-gray-400 hover:text-gray-600 text-xl leading-none"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        ×
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

export default Modal;
