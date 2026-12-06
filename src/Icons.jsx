import React from 'react';

function SvgIcon({ children, className = '', ...props }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden="true"
            {...props}
        >
            {children}
        </svg>
    );
}

export const ChefHat = (props) => (
    <SvgIcon {...props}>
        <path d="M6 13a4 4 0 0 1 .4-8A5.7 5.7 0 0 1 12 2a5.7 5.7 0 0 1 5.6 3A4 4 0 0 1 18 13" />
        <path d="M6 13h12v8H6zM6 17h12" />
    </SvgIcon>
);

export const Sparkles = (props) => (
    <SvgIcon {...props}>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
        <path d="m19 14 1 2.5 2 1-2 1-1 2.5-1-2.5-2-1 2-1 1-2.5ZM5 2l.8 2.2L8 5l-2.2.8L5 8l-.8-2.2L2 5l2.2-.8L5 2Z" />
    </SvgIcon>
);

export const Camera = (props) => (
    <SvgIcon {...props}>
        <path d="M14 5h-4L8 8H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-3l-2-3Z" />
        <circle cx="12" cy="13" r="3" />
    </SvgIcon>
);

export const ArrowLeft = (props) => (
    <SvgIcon {...props}>
        <path d="m12 19-7-7 7-7M5 12h14" />
    </SvgIcon>
);

export const X = (props) => (
    <SvgIcon {...props}>
        <path d="m18 6-12 12M6 6l12 12" />
    </SvgIcon>
);

export const CheckCircle = (props) => (
    <SvgIcon {...props}>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
    </SvgIcon>
);

export const AlertCircle = (props) => (
    <SvgIcon {...props}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16.5h.01" />
    </SvgIcon>
);

export const Heart = (props) => (
    <SvgIcon {...props}>
        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
    </SvgIcon>
);
