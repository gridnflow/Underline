// 로컬 모드: Firebase 로그인/동기화를 끄고 로컬 저장소(localStorage)만 사용한다.
// 나중에 폰 동기화가 필요해지면 .env.local에서 NEXT_PUBLIC_LOCAL_MODE를 지우고
// 재빌드하면 Firebase 로그인 방식으로 되돌아간다.
export const LOCAL_MODE = process.env.NEXT_PUBLIC_LOCAL_MODE === "1";
