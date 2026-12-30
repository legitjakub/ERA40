type Props = { className?: string; viewBox?: string };

/** The open suitcase of the quiz and of the homepage. What lies in it stands between the lid and the front. */
export const CaseLid = ({ className, viewBox = "0 0 600 800" }: Props) => (
  <svg className={className} viewBox={viewBox} aria-hidden="true"><path fill="#0b1b33" d="M62 236h476a30 30 0 0 1 30 30v394H32V266a30 30 0 0 1 30-30z" /><path fill="#fff" d="M64 268h472v380H64z" /><path fill="#ffed00" d="M150 268h26v380h-26zM424 268h26v380h-26z" /></svg>
);
export const CaseFront = ({ className, viewBox = "0 0 600 800" }: Props) => (
  <svg className={className} viewBox={viewBox} aria-hidden="true"><path fill="#0b1b33" d="M12 612h576v156a32 32 0 0 1-32 32H44a32 32 0 0 1-32-32z" /><path fill="#ffed00" d="M0 600h600v28H0zM112 616h62v50h-62zM426 616h62v50h-62z" /><path fill="none" stroke="#ffed00" strokeWidth="18" strokeLinecap="round" d="M236 736v-22q0-22 22-22h84q22 0 22 22v22" /></svg>
);
