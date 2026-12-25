import voeplWebsite, { Opening as voeplOpening } from './voepl-website.jsx';
import gemOpalus, { Opening as gemOpalusOpening } from './gem-opalus-identity.jsx';
import amanoya, { Opening as amanoyaOpening } from './amanoya-mascot.jsx';
import flowid, { Opening as flowidOpening } from './flowid-collateral.jsx';
import wordpressJapan, { Opening as japanOpening } from './wordpress-japan.jsx';
import nft, { Opening as nftOpening } from './nft-projects.jsx';
import aiVideo from './ai-video.jsx';

export const caseBlocks = {
    'voepl-website': voeplWebsite,
    'gem-opalus-identity': gemOpalus,
    'amanoya-mascot': amanoya,
    'flowid-collateral': flowid,
    'wordpress-japan': wordpressJapan,
    'nft-projects': nft,
    'ai-video': aiVideo,
};

export const caseOpenings = {
    'voepl-website': voeplOpening,
    'gem-opalus-identity': gemOpalusOpening,
    'amanoya-mascot': amanoyaOpening,
    'flowid-collateral': flowidOpening,
    'nft-projects': nftOpening,
    'wordpress-japan': japanOpening,
};
