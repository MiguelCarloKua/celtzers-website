function Icon({ size = 18, children }: { size?: number; children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="flex-none">
      {children}
    </svg>
  );
}
export const DownloadIcon = () => <Icon><path d="M12 4v11" /><path d="M7 11l5 5 5-5" /><path d="M5 20h14" /></Icon>;
export const CopyIcon = () => <Icon><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></Icon>;
export const EditIcon = () => <Icon><path d="M4 20h4L19 9l-4-4L4 16z" /></Icon>;
export const CheckIcon = ({ size }: { size?: number }) => <Icon size={size}><path d="M5 12.5l4.5 4.5L19 7.5" /></Icon>;
export const OutIcon = () => <Icon size={16}><path d="M14 5h5v5" /><path d="M19 5l-9 9" /><path d="M18 14v5H5V6h5" /></Icon>;
export const AlertIcon = () => <Icon size={22}><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5" /><path d="M12 16.5v.01" /></Icon>;
export const CloseIcon = () => <Icon><path d="M6 6l12 12M18 6L6 18" /></Icon>;
export const StarIcon = ({ on }: { on?: boolean }) => <Icon size={20}><path fill={on ? "#ef7d63" : "none"} stroke={on ? "#ef7d63" : "currentColor"} d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900 6.800 19.700l1-5.900L3.500 9.700l5.900-.8z" /></Icon>;
export const UndoIcon = () => <Icon><path d="M9 7L4 12l5 5" /><path d="M4 12h10a6 6 0 0 1 6 6" /></Icon>;
export const RedoIcon = () => <Icon><path d="M15 7l5 5-5 5" /><path d="M20 12H10a6 6 0 0 0-6 6" /></Icon>;
export const UpIcon = () => <Icon><path d="M12 19V5M6 11l6-6 6 6" /></Icon>;
export const DownIcon = () => <Icon><path d="M12 5v14M6 13l6 6 6-6" /></Icon>;
export const PrintIcon = () => <Icon><path d="M7 9V4h10v5" /><rect x="4" y="9" width="16" height="8" rx="1.500" /><path d="M7 14h10v6H7z" /></Icon>;
export const BookIcon = () => <Icon><path d="M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14" /></Icon>;
export const MoreIcon = () => <Icon><path d="M6 9l6 6 6-6" /></Icon>;
export const NoteIcon = () => <Icon><path d="M5 4h14v11l-5 5H5z" /><path d="M14 20v-5h5M8.500 9h7M8.500 13h3" /></Icon>;
