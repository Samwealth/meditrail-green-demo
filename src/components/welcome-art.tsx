import Image from "next/image";

export function WelcomeArt({ className = "" }: { className?: string }) {
  return (
    <div className={`welcome-art ${className}`.trim()}>
      <Image
        src="/welcome-meditrail.jpg"
        alt="Medical report and diagnostic paperwork on a desk"
        width={735}
        height={488}
        unoptimized
      />
    </div>
  );
}
