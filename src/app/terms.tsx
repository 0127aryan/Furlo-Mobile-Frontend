import { CommunityDisclaimerFooter } from '@/components/common/CommunityDisclaimerFooter';
import { InfoPageLayout } from '@/components/common/InfoPageLayout';
import { TermsBody } from '@/components/legal/TermsBody';

export default function TermsScreen() {
  return (
    <InfoPageLayout title="Terms of Service">
      <TermsBody />
      <CommunityDisclaimerFooter />
    </InfoPageLayout>
  );
}
