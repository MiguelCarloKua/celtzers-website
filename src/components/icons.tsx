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
