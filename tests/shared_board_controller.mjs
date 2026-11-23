// Self-contained shared board/footer layout regression. Node 22+ and Chromium.
// Uses only public shared browser assets; no installed game or rendered fixture.
import {createServer} from 'node:http';
import {readFile, mkdir, writeFile} from 'node:fs/promises';
import {resolve, join, extname, sep} from 'node:path';
import {spawn} from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const output = join(root, '.test_data', 'shared-board-controller');
const chrome = process.argv[2] || process.env.CHROME_BIN || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function protocol(url) {
	const socket = new WebSocket(url), requests = new Map();
	let id = 0;
	socket.addEventListener('message', event => {
		const message = JSON.parse(event.data), pending = requests.get(message.id);
		if (pending) {
			requests.delete(message.id);
			message.error ? pending.reject(new Error(JSON.stringify(message.error))) : pending.resolve(message.result);
		}
	});
	await new Promise((resolve, reject) => {
		socket.addEventListener('open', resolve, {once:true});
		socket.addEventListener('error', reject, {once:true});
	});
	return {socket, send(method, params = {}) {
		return new Promise((resolve, reject) => {
			requests.set(++id, {resolve, reject});
			socket.send(JSON.stringify({id, method, params}));
		});
	}};
}

const assertions = `
addEventListener('unhandledrejection',event=>window.qaResult={run:Number(new URLSearchParams(location.search).get('run')),checks:0,failures:1,error:String(event.reason),stack:event.reason?.stack});
(async () => {
	let checks = 0;
	const check = (ok, message) => { checks++; window.qaProgress=message; if (!ok) throw new Error(message); };
	const settle = async () => { for (let frame = 0; frame < 10; frame++) await new Promise(requestAnimationFrame); };
	const board = document.querySelector('#board'), replay = document.querySelector('#replay');
	const footer = document.querySelector('.game-board-stats'), status = document.querySelector('#status');
	const count = Number(new URLSearchParams(location.search).get('seats'));
	const presentation = new URLSearchParams(location.search).get('cards');
	const run = Number(new URLSearchParams(location.search).get('run'));
	const diceElement=document.createElement('div');document.body.append(diceElement);
	const dice=new StarGamesDiceRoll(diceElement), mediaReduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
	const roll={revision:1,active:true,elapsed:.12,duration:1.05,rolls:[{start:0,duration:1.05,dice:[3,5]}]};
	dice.update(roll,{dice:[3,5]});
	check(diceElement.dataset.rolling===String(!mediaReduced)&&diceElement.children.length===2,'Public dice animate accepted host rolls and respect device reduced motion');
	const nodes=[...diceElement.children];await new Promise(r=>setTimeout(r,65));
	dice.update({...roll,elapsed:.2},{dice:[3,5],paused:true});
	const pose=nodes[0].style.transform;await new Promise(r=>setTimeout(r,65));
	check(nodes[0].style.transform===pose&&nodes.every((node,index)=>node===diceElement.children[index]),'Pausing and duplicate syncs preserve dice controls and the host timeline');
	dice.update({...roll,active:false,elapsed:1.05},{dice:[3,5]});
	check(diceElement.dataset.rolling==='false'&&diceElement.getAttribute('aria-label').includes('total 8')&&nodes[0].dataset.value==='3'&&nodes[1].dataset.value==='5','Settled reconnects show the exact accepted dice without replay');
	dice.update({...roll,revision:2,elapsed:0},{dice:[3,5],reduced:true});
	check(diceElement.dataset.rolling==='false'&&nodes[1].dataset.value==='5','Host reduced motion also settles dice immediately');
	dice.destroy();diceElement.remove();
	const captureCue = document.createElement('span'); captureCue.className = 'game-capture-ring'; captureCue.setAttribute('aria-hidden','true'); captureCue.hidden = true; board.append(captureCue);
	check(getComputedStyle(captureCue).display === 'none', 'Capture cues can be hidden without changing the board');
	captureCue.hidden = false;
	check(getComputedStyle(captureCue).pointerEvents === 'none' && getComputedStyle(captureCue).animationName === 'none' && getComputedStyle(captureCue,'::after').backgroundImage.includes('svg'), 'Shared capture cues use static crossed blades and never intercept input');
	captureCue.remove();
	const measure = () => ({board:board.getBoundingClientRect().toJSON(), footer:footer.getBoundingClientRect().toJSON()});
	const layout = caption => {
		const {board:b, footer:f} = measure();
		check(Math.abs(b.width - b.height) < 1 && b.width >= 44, caption + ': square usable board');
		check(b.left >= -1 && b.right <= innerWidth + 1 && b.top >= 0 && b.bottom <= innerHeight + 1, caption + ': board stays in viewport');
		check(status.getBoundingClientRect().bottom <= b.top + 1, caption + ': status precedes board');
		check(f.top >= b.bottom - 1 && f.bottom <= innerHeight + 1, caption + ': complete stats follow board');
		check(document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight + 1, caption + ': no page scrollbars ' + JSON.stringify({width:innerWidth,height:innerHeight,...measure(),scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight}));
		check(footer.scrollWidth <= footer.clientWidth + 1 && footer.scrollHeight <= footer.clientHeight + 1, caption + ': footer has no internal overflow');
		check([...footer.children].every(card => [card, ...card.children].every(element => element.scrollWidth <= element.clientWidth + 1)), caption + ': names and counters fit cards');
		return measure();
	};
	const unchanged = (before, after, caption) => check(['x','y','width','height'].every(key => Math.abs(before[key] - after[key]) < 1), caption + ' ' + JSON.stringify({before,after,controls:document.querySelector('.game-board-controls').getBoundingClientRect().toJSON()}));
	try {
		await document.fonts.ready;
		const guideItems=[{section:'Moves',heading:'First <move>',detail:'Literal [public] rules.',image:'/ui/playful/control-help.svg',description:'A public example'},{section:'Rules',heading:'Second rule',detail:'A separate topic.',image:'/ui/playful/control-help.svg',description:'Another public example'}];
		const pagedGuide=new StarGamesIllustratedGuide(document.querySelector('main'),{paged:true});pagedGuide.setItems(guideItems);pagedGuide.open();await settle();
		check(pagedGuide.lesson.querySelector('h3').textContent==='First <move>'&&pagedGuide.previous.disabled,'Paged help starts at a literal movement lesson');
		pagedGuide.next.click();await settle();const guideImage=pagedGuide.lesson.querySelector('img');pagedGuide.setItems(guideItems);
		check(pagedGuide.page===1&&pagedGuide.lesson.querySelector('img')===guideImage&&pagedGuide.next.disabled,'Paged help retains page and image on duplicate sync');
		const guideActions=pagedGuide.actions.getBoundingClientRect(),guideBox=pagedGuide.dialog.getBoundingClientRect();
		check(guideBox.left>=0&&guideBox.right<=innerWidth&&guideActions.top>=0&&guideActions.bottom<=innerHeight&&pagedGuide.dialog.scrollWidth<=pagedGuide.dialog.clientWidth+1,'Paged help and its actions fit without horizontal overflow');
		pagedGuide.tabs.children[0].click();check(pagedGuide.page===0&&pagedGuide.topics.selectedOptions[0].textContent==='First <move>','Section buttons select the matching topic');
		pagedGuide.close();pagedGuide.dialog.remove();
		const demoGuide=new StarGamesIllustratedGuide(document.querySelector('main'),{heading:'Tutorial',paged:true});
		const demoItems=[{section:'Moves',heading:'Move example',detail:'A public illustration.',image:'/ui/playful/control-help.svg',description:'An annotated static example',demonstration:{background:'/ui/playful/score-ledger.svg',sprites:[{image:'/ui/playful/control-help.svg',rect:[.1,.2,.2,.2]}],steps:[{caption:'Literal <move>',duration:1,moves:[{sprite:0,rect:[.6,.2,.2,.2]}]},{caption:'Continue from the last move',duration:1,moves:[{sprite:0,rect:[.6,.6,.2,.2]}]}]}}];
		demoGuide.setItems(demoItems);demoGuide.open();demoGuide.setReducedMotion(false);await settle();
		check(demoGuide.header.contains(demoGuide.dialog.querySelector('[data-guide-close]'))&&demoGuide.dialog.querySelector('[data-guide-close]').textContent==='×','Tutorial has a fixed accessible X in its header');
		const demo=demoGuide.demonstration;demo.advance(.95);const moved=parseFloat(demo.actors[0].style.left);demoGuide.setItems(demoItems);
		check(moved>10&&moved<60&&demoGuide.demonstration===demo&&demo.overlay.querySelector('path'),'Demonstration moves artwork along its visible route and survives duplicate state');
		const guideSize=demoGuide.dialog.getBoundingClientRect(),guideText=demoGuide.lesson.textContent;
		demo.stage.focus();demo.stage.click();const elapsed=demo.elapsed;await settle();const pausedStyle=getComputedStyle(demo.stage);check(demo.elapsed===elapsed&&pausedStyle.outlineColor==='rgb(255, 66, 98)'&&pausedStyle.outlineWidth==='2px','Pausing preserves the phase and shows a red border');
		demo.stage.click();check(demo.elapsed===elapsed&&demo.playing&&getComputedStyle(demo.stage).outlineStyle==='none','Resuming keeps the phase and hides the border even while focused');demo.restart();
		demo.advance(1.6);demo.advance(1);check(parseFloat(demo.actors[0].style.left)>59.9&&parseFloat(demo.actors[0].style.top)===20,'Sequential examples retain the previous move instead of resetting their board');
		demo.advance(.95);check(parseFloat(demo.actors[0].style.left)>59.9&&parseFloat(demo.actors[0].style.top)>20,'The next move continues from that retained position');
		await settle();const stableSize=demoGuide.dialog.getBoundingClientRect();check(Math.abs(stableSize.height-guideSize.height)<1&&Math.abs(stableSize.width-guideSize.width)<1&&demoGuide.lesson.textContent===guideText&&!demoGuide.dialog.querySelector('.game-guide-demo-caption,.game-guide-demonstration .game-action-row'),'Instructions and guide geometry stay fixed across animation steps');
		demoGuide.setReducedMotion(true);check(demo.element.hidden&&!demoGuide.staticImage.hidden,'Reduced motion keeps a static reference');demoGuide.close();demo.destroy();demoGuide.dialog.remove();
		const trayHost=document.createElement('div');document.querySelector('main').append(trayHost);let trayChoice=-1;const tray=new StarGamesPieceTray(trayHost,key=>trayChoice=key);
		const stock=[{key:1,label:'Example piece',image:'/ui/playful/control-help.svg',count:2,enabled:true},{key:2,label:'Empty piece',image:'/ui/playful/control-help.svg',count:0,enabled:true}];tray.update(stock,1);const trayButton=tray.buttons[0];tray.update(stock,1);trayButton.click();
		check(tray.buttons[0]===trayButton&&trayChoice===1&&trayButton.getAttribute('aria-pressed')==='true'&&tray.buttons[1].disabled,'Reserve controls retain identity and expose only available stock');trayHost.remove();
		// Six public metrics fit two shared rows without borrowing a game module.
		const denseHost=document.createElement('div');denseHost.className='game-board-ui game-board-stats';denseHost.style.cssText='position:fixed;left:-2000px;top:0;display:block';
		const denseCard=document.createElement('aside');denseCard.className='game-score-card game-ledger game-compact-stats game-current-stats game-player-panel game-dense-counters';
		denseCard.innerHTML='<p>Long literal player name</p><div class="game-score-status"><span class="game-score-feedback">WHITE · YOUR TURN</span><output class="game-score-clock">5:00</output></div><div class="game-stat-grid">'+Array.from({length:6},(_,i)=>'<span class="game-stat-item"><img src="/ui/playful/stat-victory.svg" alt="Public metric '+i+'"><span>x '+(i?2:8)+'</span></span>').join('')+'</div>';
		denseHost.append(denseCard);document.body.append(denseHost);
		for(const width of [140,180,220]){
			denseHost.style.width=width+'px';await settle();
			const metrics=[...denseCard.querySelectorAll('.game-stat-item')],rows=new Set(metrics.map(item=>Math.round(item.getBoundingClientRect().top)));
			check(rows.size===2&&metrics.every(item=>item.scrollWidth<=item.clientWidth+1),'Dense shared counters retain six readable metrics in two rows at '+width+'px');
			check(denseCard.querySelector('p').textContent==='Long literal player name'&&denseCard.querySelector('.game-score-status').scrollWidth<=denseCard.querySelector('.game-score-status').clientWidth+1,'Dense public identity, status and clock stay readable at '+width+'px');
		}
		denseHost.remove();
		const reference=new StarGamesCardReader();
		const referenceFace=(width,height)=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><rect width="100%" height="100%" fill="#ead7a8"/></svg>');
		const referencePages=[{src:referenceFace(120,180),alt:'Literal front <rules>'},{src:referenceFace(240,120),alt:'Literal back rules'}];
		reference.showReferenceLibrary([{label:'Collection <literal>',pages:[{label:'Overview',pages:referencePages},{label:'Other topic',pages:referencePages}]}],{topic:1});
		await reference.stage.querySelector('img').decode();await settle();
		check(reference.referenceGroup.options[0].textContent==='Collection <literal>'&&reference.referenceTopic.selectedIndex===1,'Reference library restores literal collection and topic');
		const referenceFits=()=>{const image=reference.stage.querySelector('img').getBoundingClientRect(),stage=reference.stage.getBoundingClientRect();return image.left>=stage.left-1&&image.right<=stage.right+1&&image.top>=stage.top-1&&image.bottom<=stage.bottom+1&&reference.stage.scrollHeight<=reference.stage.clientHeight+1;};
		check(reference.referenceGroup.getBoundingClientRect().height>=44&&referenceFits(),'Reference menu touch targets and portrait page fit without scrolling');
		reference.flipPage();await reference.stage.querySelector('img').decode();await settle();check(referenceFits(),'Landscape reference back refits without scrolling');
		reference.referenceTopic.selectedIndex=0;reference.referenceTopic.dispatchEvent(new Event('change'));await reference.stage.querySelector('img').decode();await settle();check(reference.page===0&&referenceFits(),'Changing a reference topic resets to its fitted front');
		reference.showReferenceGallery([{id:'example',label:'Collection <literal>',pages:[{id:'overview',label:'Overview',pages:referencePages},{id:'other',label:'Second topic',pages:referencePages}]}],{heading:'Rules <literal>'});await settle();
		check(reference.galleryGrid.children.length===2&&reference.heading.textContent==='Rules <literal>'&&reference.referenceMenu.hidden,'Reference galleries show all supplied cards and literal headings without dropdowns');
		const galleryStage=reference.stage.getBoundingClientRect();check([...reference.galleryGrid.children].every(tile=>{const rect=tile.getBoundingClientRect();return rect.top>=galleryStage.top-1&&rect.bottom<=galleryStage.bottom+1&&rect.left>=galleryStage.left-1&&rect.right<=galleryStage.right+1&&rect.height>=44&&rect.width>=44;}),'Reference gallery fits named touch targets without scrolling');
		reference.galleryGrid.children[1].click();await reference.stage.querySelector('img').decode();await settle();check(!reference.galleryShowing&&referenceFits(),'Gallery card opens in the fitted two-sided reader');
		reference.stage.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,button:0,clientX:4,clientY:4}));reference.stage.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:4,clientY:4}));reference.dialog.dispatchEvent(new Event('cancel',{cancelable:true}));check(reference.open&&!reference.galleryShowing,'Back-only references ignore background taps and Escape');
		reference.topBack.click();check(reference.galleryShowing&&reference.galleryGrid.children.length===2,'Back restores the reference gallery');reference.topBack.click();check(!reference.open,'Gallery Back closes Help');
		reference.showReferenceGallery([{label:'First collection',pages:[{label:'One',pages:referencePages},{label:'Two',pages:referencePages}]},{label:'Second collection',pages:[{label:'Three',pages:referencePages}]}],{browse:true,group:1});await settle();check(!reference.galleryTabs.hidden&&reference.galleryGrid.children.length===1,'Setup galleries restore a selected collection with compact buttons');reference.galleryTabs.firstChild.click();await settle();check(reference.galleryGrid.children.length===2,'Setup collection buttons show all cards for their collection');
		reference.showReferenceGallery([{id:'inline',label:'Literal <collection>',pages:[{id:'one',label:'First <card>',pages:referencePages},{id:'two',label:'Second card',pages:referencePages}]}],{inlineFlip:true});await settle();
		const inlineCards=[...reference.galleryGrid.children],firstInline=inlineCards[0],secondInline=inlineCards[1],inlineImage=firstInline.querySelector(':scope > img');await inlineImage.decode();await settle();
		check(inlineCards.length===2&&firstInline.tagName==='SECTION'&&firstInline.getAttribute('aria-label')==='First <card>','Inline galleries use literal named sections without inspect buttons');
		check(firstInline.getBoundingClientRect().width>=Math.min(350,reference.stage.clientWidth-24),'Inline reference faces retain readable widths instead of fitting thumbnails');
		firstInline.querySelector('[data-reference-flip]').click();await inlineImage.decode();await settle();
		check(firstInline.dataset.referenceSide==='1'&&secondInline.dataset.referenceSide==='0'&&inlineImage.alt==='Literal back rules','Independent flips change only the chosen face and its accessible rules');
		inlineImage.click();reference.fitGallery();await settle();check(reference.galleryShowing&&reference.pages===null&&firstInline.dataset.referenceSide==='1','Artwork clicks and refitting preserve the gallery and flipped side');
		check(inlineCards.every(tile=>{const flip=tile.querySelector('[data-reference-flip]'),r=flip.getBoundingClientRect();return r.width>=44&&r.height>=44&&flip.getAttribute('aria-label').includes('Flip ');})&&!document.querySelector('[title]'),'Each reference has an accessible 44px flip without tooltips');
		secondInline.scrollIntoView({block:'start'});await settle();const inlineBounds=reference.stage.getBoundingClientRect(),lastFlip=secondInline.querySelector('button').getBoundingClientRect();check(lastFlip.top>=inlineBounds.top-1&&lastFlip.bottom<=inlineBounds.bottom+1,'Scrolling reaches later inline reference controls');
		reference.dialog.dispatchEvent(new Event('cancel',{cancelable:true}));check(reference.open&&reference.galleryShowing,'Inline reference help keeps explicit Back-only dismissal');reference.topBack.click();check(!reference.open,'Inline Back exits Help directly');
		reference.showCard(StarGamesCard({layout:'symbol',name:'Ordinary card',detail:'Literal rules'}));check(reference.referenceMenu.hidden&&!reference.dialog.classList.contains('has-reference-menu')&&!reference.dialog.classList.contains('has-inline-references')&&!reference.backOnly&&!reference.galleryGroups,'Ordinary readers clear reference navigation and retain original dismissal');reference.close();reference.referenceObserver.disconnect();reference.dialog.remove();
		const publicTrack=new StarGamesProgressTrack();publicTrack.update({progress:20,steps:7,approaching:4,defending:6,label:'Public attack 4; defense 6'});
		check(publicTrack.dots.children.length===8&&publicTrack.element.getAttribute('aria-label')==='Public attack 4; defense 6'&&publicTrack.marker.style.getPropertyValue('--progress')==='1','Public progress track clamps position and exposes both counts without color alone');
		window.qaLayout = new StarGamesBoardLayout(board, replay);
		await settle();
		check(footer.children.length === count, 'Synthetic roster contains requested seat count');
		check(!document.querySelector('[title]'), 'Synthetic controls omit hover tooltips');
        const cameraView=document.createElement('div');cameraView.style.cssText='position:fixed;left:-2000px;top:0;width:240px;height:180px';const surface=document.createElement('div');cameraView.append(surface);document.body.append(cameraView);
        const camera=new StarGamesBoardCamera(cameraView,{surface});check(camera.maxZoom===4,'Existing camera callers retain their maximum zoom');let selected=0;cameraView.addEventListener('click',()=>selected++);
        cameraView.dispatchEvent(new WheelEvent('wheel',{deltaY:-300,clientX:-1880,clientY:90,bubbles:true,cancelable:true}));check(camera.zoom>1,'Shared inline wheel magnifies the map');
        const pointer=(type,id,x,y,target=cameraView)=>target.dispatchEvent(new PointerEvent(type,{pointerId:id,clientX:-2000+x,clientY:y,button:0,bubbles:true,cancelable:true,pointerType:'touch'}));
        pointer('pointerdown',1,60,80);pointer('pointermove',1,100,110,window);pointer('pointerup',1,100,110,window);cameraView.dispatchEvent(new MouseEvent('click',{detail:1,bubbles:true}));check(selected===0&&camera.pan.x>0,'Shared map drag suppresses gameplay click');
        camera.reset();pointer('pointerdown',2,60,80);pointer('pointerdown',3,120,80);pointer('pointermove',3,180,80,window);pointer('pointerup',3,180,80,window);pointer('pointerup',2,60,80,window);check(camera.zoom>1,'Shared touch pinch magnifies inline');
        const z=camera.zoom;camera.cancel();pointer('pointermove',3,220,80,window);check(camera.zoom===z,'Canceled gesture cannot move the map later');
        camera.reset();check(camera.zoom===1&&camera.pan.x===0&&camera.pan.y===0,'Shared fit restores the camera');camera.destroy();
        const fitArea=document.createElement('div');fitArea.style.cssText='position:fixed;left:-1960px;top:30px;width:120px;height:100px';document.body.append(fitArea);
        const fullCamera=new StarGamesBoardCamera(cameraView,{surface,fitElement:fitArea});fullCamera.zoomAt(2,{x:100,y:80});const projected=fullCamera.project(.5,.5);
        check(Math.abs(projected.x-100)<1&&Math.abs(projected.y-80)<1&&surface.style.width==='120px','Full-canvas camera preserves the fitted center and pointer anchor');
        fullCamera.pan={x:9000,y:9000};fullCamera.apply();const reachable=fullCamera.project(.5,.5);check(reachable.x-120<=240&&reachable.y-100<=180,'Full-canvas pan limits keep part of the map reachable');
        fullCamera.destroy();fitArea.remove();cameraView.remove();
        const row=new StarGamesPlayerRow(()=>{});row.update({display_name:'Name <tag> [literal]',color:'#000000',pose:0},[{icon:'/ui/playful/table-cards.svg',label:'Public cards',value:7}],true);const original=row.element;
        row.update({display_name:'Updated player',color:'#ffffff',pose:1},[{icon:'/ui/playful/table-cards.svg',label:'Public cards',value:8}],false);check(row.element===original&&row.element.getAttribute('aria-label').includes('Public cards: 8')&&!row.element.querySelector('tag'),'Shared player updates preserve the accessible target and literal names');
        const metrics=Array.from({length:6},(_,index)=>({icon:'/ui/playful/stat-victory.svg',label:'Public stat '+index,caption:'Stat '+index,value:index}));
        const statHost=document.createElement('div');statHost.style.cssText='position:fixed;left:-2000px;top:0;width:280px;padding:0;grid-template-columns:minmax(0,1fr)';statHost.className='game-controller';document.body.append(statHost);
        row.element.classList.add('is-detailed','has-stat-labels');row.update({display_name:'Player <tag>',color:'#ffffff',pose:1},metrics,true);statHost.append(row.element);await settle();
        check([...row.stats.children].every(item=>getComputedStyle(item).display!=='none'&&getComputedStyle(item.lastChild).display!=='none'),'Detailed public rows show all six counters and their labels');
        const grid=new StarGamesStatGrid();grid.update(metrics);statHost.append(grid.element);const heldValue=grid.element.firstChild.lastChild.firstChild;metrics[0].value=9;grid.update(metrics);await settle();
        check(heldValue===grid.element.firstChild.lastChild.firstChild&&heldValue.textContent==='9'&&!statHost.querySelector('tag'),'Public stat grids update existing literal-text counters');
        check(grid.element.scrollWidth<=grid.element.clientWidth+1,'Stat grid wraps within a phone-width surface');
        const luminance=color=>{const channels=color.match(/[0-9.]+/g).slice(0,3).map(Number).map(value=>{value/=255;return value<=.04045?value/12.92:((value+.055)/1.055)**2.4;});return .2126*channels[0]+.7152*channels[1]+.0722*channels[2];};
        const contrast=(first,second)=>{const a=luminance(first),b=luminance(second);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);};
        row.element.classList.add('is-dark','has-identity-turn-outline');row.update({display_name:'Black identity',color:'#000000',pose:1},metrics,true);grid.element.classList.add('is-dark');await settle();
        check(contrast(getComputedStyle(row.name).color,'rgb(6,29,48)')>=4.5,'Dark public rows retain readable black identity names');
        check(contrast(getComputedStyle(row.element).outlineColor,'rgb(6,29,48)')>=4.5,'Dark current-turn outlines remain visible for black identities');
        check(contrast(getComputedStyle(heldValue).color,getComputedStyle(grid.element.firstChild).backgroundColor)>=4.5,'Dark inspector values retain readable contrast');
        const mapTarget=document.createElement('button');mapTarget.className='game-board-hit-target';mapTarget.setAttribute('aria-label','Inspect map site');statHost.append(mapTarget);const targetStyle=getComputedStyle(mapTarget);check(targetStyle.backgroundImage==='none'&&targetStyle.backgroundColor==='rgba(0, 0, 0, 0)'&&parseFloat(targetStyle.borderTopWidth)===0&&mapTarget.getBoundingClientRect().width>=44,'Map hit targets preserve transparent 44px geometry');mapTarget.disabled=true;check(getComputedStyle(mapTarget).backgroundImage==='none'&&getComputedStyle(mapTarget).backgroundColor==='rgba(0, 0, 0, 0)','Disabled map targets cannot gain a themed button surface');
        metrics[0].highlighted=true;grid.update(metrics);check(grid.element.firstChild.firstChild.classList.contains('game-stat-highlight'),'Public award icon gains a static gold outline');
        const cost=StarGamesCostRow([{icon:'/ui/playful/table-cards.svg',label:'Wood',available:false}]);statHost.append(cost);check(cost.firstChild.alt==='Wood missing'&&getComputedStyle(cost.firstChild).filter.includes('grayscale'),'Missing material is grey with literal accessible meaning');
        const counted=StarGamesCostRow([{icon:'/ui/playful/table-cards.svg',label:'Wood <literal>',owned:2,required:3,available:false}]);counted.classList.add('is-dark');statHost.append(counted);check(counted.firstChild.getAttribute('aria-label')==='Wood <literal>: have 2, need 3'&&counted.firstChild.querySelector('strong').textContent==='2 / 3'&&counted.firstChild.querySelector('small').textContent==='Need 1 more'&&!counted.querySelector('literal'),'Counted materials show literal names and exact progress');
        const statusCosts=StarGamesCostRow([{icon:'/ui/playful/table-cards.svg',label:'Ready',owned:2,required:2,available:true},{icon:'/ui/playful/table-cards.svg',label:'Short',owned:1,required:3,available:false}],{highlightCounts:true});statusCosts.classList.add('is-dark');statHost.append(statusCosts);check(getComputedStyle(statusCosts.children[0].querySelector('strong')).color==='rgb(145, 255, 200)'&&getComputedStyle(statusCosts.children[1].querySelector('strong')).color==='rgb(255, 152, 172)','Opt-in cost quantities clearly distinguish sufficient and missing materials');check(!counted.classList.contains('has-status-counts'),'Existing cost rows retain their default styling');
        const iconCosts=StarGamesCostRow([{icon:'/ui/playful/table-cards.svg',label:'Resource <literal>',owned:1,required:2,available:false}],{iconOnly:true});statHost.append(iconCosts);check(iconCosts.textContent==='1 / 2'&&!iconCosts.querySelector('small')&&iconCosts.firstChild.getAttribute('aria-label').includes('Resource <literal>'),'Icon-only materials retain accessible meaning and omit prose');
        const compactCost=StarGamesCostRow([{icon:'/ui/playful/stat-resources.svg',label:'Material',owned:1,required:2,available:false}],{iconOnly:true,compact:true});statHost.append(compactCost);check(compactCost.textContent==='1/2'&&compactCost.getBoundingClientRect().height<52&&compactCost.firstChild.getAttribute('aria-label').includes('have 1, need 2'),'Compact costs retain ownership and accessibility in a small horizontal chip');
        let inventoryOpened=0;const inventory=new StarGamesResourceHand(()=>inventoryOpened++);inventory.element.classList.add('is-compact');statHost.append(inventory.element);const inventoryItems=Array.from({length:5},(_,index)=>({icon:'/ui/playful/table-cards.svg',label:'Resource '+index,amount:index,color:'#27ad68'}));inventory.update(inventoryItems);const heldAmount=inventory.amounts[0];inventoryItems[0].amount=3;inventory.update(inventoryItems);check(inventory.amounts[0]===heldAmount&&heldAmount.textContent==='3'&&inventory.element.getAttribute('aria-label').includes('Resource 0: 3'),'Inventory snapshots preserve the live accessible count target');inventory.element.click();check(inventoryOpened===1&&inventory.element.getBoundingClientRect().height>=44,'Shared inventory has one inspect action and a full touch target');
        inventoryItems[1].amount=0;inventory.update(inventoryItems);check(Number(getComputedStyle(inventory.element.children[1]).opacity)<.5&&parseFloat(getComputedStyle(inventory.amounts[1]).fontSize)<=16,'Empty resources and compact count badges communicate availability');
        const inventorySection=document.createElement('section');inventorySection.className='game-table-section is-compact has-compact-header has-dense-inventory';inventorySection.style.cssText='position:fixed;left:16px;top:180px;width:264px;z-index:50';statHost.append(inventorySection);
        const inventoryHeader=document.createElement('header'),inventoryHeading=document.createElement('h2'),inventoryFlip=document.createElement('button'),inventoryIcon=document.createElement('img'),inventoryBody=document.createElement('div');inventoryHeading.textContent='Resources';inventoryFlip.type='button';inventoryFlip.className='game-secondary game-icon-only';inventoryFlip.setAttribute('aria-label','Show development cards');inventoryFlip.setAttribute('aria-pressed','false');inventoryIcon.src='/ui/playful/control-rotate.svg';inventoryIcon.alt='';inventoryFlip.append(inventoryIcon);inventoryHeader.append(inventoryHeading,inventoryFlip);inventoryBody.className='game-table-section-content';inventorySection.append(inventoryHeader,inventoryBody);
        let denseInspections=0;const denseResources=new StarGamesResourceHand(()=>denseInspections++),denseCards=new StarGamesResourceHand(()=>denseInspections++,{label:'Inspect development cards'});for(const hand of [denseResources,denseCards]){hand.element.classList.add('is-compact','is-dense');inventoryBody.append(hand.element);}denseCards.element.hidden=true;denseResources.update(inventoryItems);
        const emptyCards=Array.from({length:5},()=>({empty:true,amount:0,label:'Empty card slot'}));denseCards.update(emptyCards);
        const handRects=hand=>[...hand.element.children].map(card=>card.getBoundingClientRect().toJSON()),sameRects=(before,after)=>before.every((rect,index)=>['x','y','width','height'].every(key=>Math.abs(rect[key]-after[index][key])<.1));
        inventoryFlip.addEventListener('click',()=>{const cards=inventoryFlip.getAttribute('aria-pressed')!=='true';inventoryFlip.setAttribute('aria-pressed',String(cards));inventoryFlip.setAttribute('aria-label',cards?'Show resources':'Show development cards');inventoryHeading.textContent=cards?'Development':'Resources';denseResources.element.hidden=cards;denseCards.element.hidden=!cards;});await settle();
        const denseSlots=handRects(denseResources),denseBadges=denseResources.amounts.map(amount=>amount.getBoundingClientRect().toJSON()),densePanel=inventorySection.getBoundingClientRect().toJSON(),denseHeader=inventoryHeader.getBoundingClientRect(),denseFlip=inventoryFlip.getBoundingClientRect(),firstDenseCard=denseResources.element.firstChild.getBoundingClientRect();
        check(denseHeader.height<=33&&parseFloat(getComputedStyle(inventoryHeading).fontSize)>=13&&parseFloat(getComputedStyle(inventoryHeading).fontSize)<=14&&inventoryHeading.getBoundingClientRect().right<=denseFlip.left,'Dense section headings fit compact headers without shrinking below readable text');
        check(denseFlip.width>=44&&denseFlip.height>=44&&inventoryIcon.getBoundingClientRect().width<=18.1&&inventoryIcon.getBoundingClientRect().height<=18.1,'Compact header artwork remains small inside a real 44px flip target');
        check([denseFlip.top+1,denseFlip.y+denseFlip.height/2,denseFlip.bottom-1].every(y=>document.elementFromPoint(denseFlip.x+denseFlip.width/2,y)?.closest('button')===inventoryFlip)&&denseFlip.bottom<=firstDenseCard.top&&denseResources.element.getBoundingClientRect().top>=denseFlip.bottom-.1&&denseBadges[4].top>=denseFlip.bottom-.1,'The full flip target stays clickable without overlapping the hand, artwork or badges');
        check(inventoryBody.getBoundingClientRect().height<=65&&firstDenseCard.top-denseHeader.bottom<=17&&denseResources.element.getBoundingClientRect().height<=61&&!inventorySection.querySelector('[title]'),'Dense inventories remove excess header and body spacing without hover text '+JSON.stringify({body:inventoryBody.getBoundingClientRect().height,gap:firstDenseCard.top-denseHeader.bottom,hand:denseResources.element.getBoundingClientRect().height}));
        inventoryFlip.click();await settle();check(sameRects(denseSlots,handRects(denseCards))&&Math.abs(inventorySection.getBoundingClientRect().height-densePanel.height)<.1&&denseCards.amounts.every(amount=>amount.hidden),'Empty card slots keep resource geometry, panel height and hidden zero badges');denseCards.element.click();check(denseInspections===1&&denseCards.element.getAttribute('aria-label').includes('Inspect development cards'),'An empty card inventory remains an accessible inspect action');
        const filledCards=emptyCards.map((item,index)=>({face:StarGamesCard({layout:'symbol',name:'Public card '+index,detail:'Read this card.'},{art:'/ui/playful/table-cards.svg'}),amount:2,label:'Public card '+index}));denseCards.update(filledCards);await settle();check(sameRects(denseSlots,handRects(denseCards))&&sameRects(denseBadges,denseCards.amounts.map(amount=>amount.getBoundingClientRect().toJSON())),'Filled card faces and counts retain every resource slot and badge anchor');
        inventoryFlip.click();await settle();check(inventoryHeading.textContent==='Resources'&&sameRects(denseSlots,handRects(denseResources))&&inventoryFlip.getAttribute('aria-pressed')==='false','Flipping back restores Resources without moving slots');inventorySection.remove();
        const flyingCard=StarGamesResourceCard(inventoryItems[0]);statHost.append(flyingCard);check(getComputedStyle(flyingCard).backgroundColor===getComputedStyle(inventory.element.firstChild).backgroundColor&&flyingCard.firstChild.src===inventory.element.firstChild.firstChild.src,'Resource flights can use the exact inventory card renderer');
        let exchanged=0;const exchange=new StarGamesExchangeButton(()=>exchanged++);statHost.append(exchange.element);const terms={giveIcon:'/ui/playful/table-cards.svg',takeIcon:'/ui/playful/stat-resources.svg',owned:3,rate:3,port:true,label:'Have 3 cards. Trade 3 for 1 token.'};exchange.update([terms]);check(exchange.element.querySelector('s').textContent==='4'&&exchange.element.querySelector('.game-exchange-port')&&exchange.element.getAttribute('aria-label').includes('Have 3'),'Discounted exchanges combine ownership, crossed-out rate and port indicator inside the action');terms.rate=4;terms.port=false;exchange.update([terms]);exchange.element.click();check(exchanged===1&&!exchange.element.querySelector('s')&&!exchange.element.querySelector('.game-exchange-port'),'Supply exchanges confirm from their terms and show no port decoration');exchange.confirmationLabel='BUILD';exchange.update([terms,terms]);check(exchange.element.textContent.split('BUILD').length===2&&!exchange.element.textContent.includes('✓'),'An exchange plan can show one explicit BUILD caption instead of checks');
        row.leader='gold';row.update({display_name:'Public leader',color:'#2463eb',pose:1},metrics);check(row.element.dataset.leader==='gold'&&row.element.getAttribute('aria-label').includes('Leader'),'Gold lead feedback has an accessible meaning');row.leader='silver';row.update({display_name:'Public leader',color:'#2463eb',pose:1},metrics);check(row.element.dataset.leader==='silver'&&getComputedStyle(row.avatar,'::after').backgroundImage.includes('table-crown-silver.svg')&&row.element.getAttribute('aria-label').includes('Joint leader'),'Tied-lead feedback uses the shared silver artwork');
        const counterEffect=new StarGamesMoneyEffect(()=>({x:100,y:100,width:20,height:24}),{amountPrefix:'',amountBadge:false,showTransfers:false,changePlacement:'right',resolveFontSize:()=>18});counterEffect.update({revision:0,active:false,money:[]},{paused:true});counterEffect.update({revision:1,active:true,elapsed:.1,duration:.65,money:[{start:0,duration:.65,seat:-1,target:-1,changes:[{seat:0,amount:1}]}]},{paused:true});check(parseFloat(counterEffect.layer.firstChild.style.left)>120&&parseFloat(counterEffect.layer.firstChild.style.top)<124,'Signed counter feedback is immediately beside its supplied amount');counterEffect.clear();counterEffect.layer.remove();
        const flightMotion=new StarGamesCardMotion(zone=>({x:zone.zone==='source'?10:210,y:100,width:40,height:60}),()=>document.createElement('div'));
        const flight={from:{zone:'source'},to:{zone:'target'},card:{id:'qa'},delay:0,duration:1.5,hold:.2,easing:'smooth'},timeline={active:true,elapsed:.1,duration:1.6,flights:[flight]};
        flightMotion.event=timeline;flightMotion.paused=true;flightMotion.tick();check(parseFloat(flightMotion.layer.firstChild.style.left)===10,'A held flight remains visible at its source');flightMotion.event={...timeline,elapsed:.85};flightMotion.tick();check(Math.abs(parseFloat(flightMotion.layer.firstChild.style.left)-110)<.01,'Smooth flights reach their midpoint halfway through travel');flightMotion.event={...timeline,elapsed:1.5};flightMotion.tick();check(!flightMotion.layer.childElementCount,'Source hold does not extend the declared flight deadline');flightMotion.event={...timeline,elapsed:.75,flights:[{...flight,hold:0,easing:undefined}]};flightMotion.tick();check(parseFloat(flightMotion.layer.firstChild.style.left)===185,'Existing flights preserve their cubic easing');flightMotion.layer.remove();
        StarGamesButtonBadge(row.element,3);check(row.element.querySelector('.game-notification-badge').textContent==='3','Count badge shows the exact public count');StarGamesButtonBadge(row.element,0);check(row.element.querySelector('.game-notification-badge').hidden,'Empty badge disappears');
        row.element.classList.remove('is-detailed','has-stat-labels');row.element.classList.add('has-headline','is-compact');row.element.style.width='96px';metrics[0].value=120;row.update({display_name:'Long <literal> name',color:'#ffffff',pose:1},metrics,true,{icon:'/ui/playful/stat-victory.svg',value:10,label:'Victory points'});await settle();
        check(row.headline.textContent==='10'&&row.name.getBoundingClientRect().right<=row.headline.getBoundingClientRect().left+1,'Headline values fit beside literal names on the smallest roster');
        check([...row.stats.children].every(item=>getComputedStyle(item).display!=='none'&&getComputedStyle(item.lastChild).display==='none'&&item.children[1].getBoundingClientRect().right<=item.getBoundingClientRect().right+1),'All six icon-only counters fit their cells, including three-digit counts');
        const turnStrip=StarGamesTurnStrip([{display_name:'Literal <name>',color:'#000000'}],0,{tracked:true,actions:['Built a house']});statHost.append(turnStrip);check(turnStrip.querySelector('.game-turn-action').textContent==='Built a house'&&!turnStrip.querySelector('name'),'Accepted turn captions remain literal and aligned with their identity');statHost.remove();

		const opening = layout('Initial');
		status.replaceChildren(document.createTextNode('Your turn.'), document.createElement('br'), document.createTextNode('Select a piece.'));
		await settle();
		unchanged(opening.board, layout('Two-line status').board, 'Two-line status retains board placement');
		replay.hidden = false;
		status.replaceChildren(document.createTextNode('Round completed.'), document.createElement('br'), document.createTextNode('Play again when ready.'));
		await settle();
		const result = layout('Result and replay');
		unchanged(opening.board, result.board, 'Result and replay retain board placement');
		const replayBefore = replay.getBoundingClientRect().toJSON();
		check(replayBefore.top >= result.board.bottom && replayBefore.bottom <= result.footer.top + 1 && replayBefore.height >= 44, 'Replay is a reachable 44px action between board and stats');
		status.textContent = 'Your turn.';
		await settle();
		unchanged(result.board, layout('Short status restored').board, 'Restoring a short status retains board placement');
		unchanged(replayBefore, replay.getBoundingClientRect().toJSON(), 'Status changes retain replay placement');
		const names = [...footer.querySelectorAll('[data-player-name]')];
		for (const [index, name] of names.entries()) name.textContent = index % 2 ? 'A Very Long Player Name 12345678' : '<Star & Player> 1234567890123456';
		await settle();
		const longNames = layout('Long names');
		check(!footer.querySelector('star'), 'Player names remain literal text');
		check(longNames.footer.height >= opening.footer.height - 1, 'Wrapping names retain sufficient footer height');
		if (longNames.footer.height > opening.footer.height + 1) {
			check(longNames.board.width <= opening.board.width + 1, 'Observed footer growth updates board fitting');
		}
		if (presentation === 'ledger') {
			const card = footer.firstElementChild;
			check(parseFloat(getComputedStyle(card).borderTopWidth) <= 10 && parseFloat(getComputedStyle(card.querySelector('p')).fontSize) <= 13, 'Template ledger cards inherit compact shared footer styling');
		} else {
			check(parseFloat(getComputedStyle(footer.firstElementChild).fontSize) <= 13 && parseFloat(getComputedStyle(footer.querySelector('output')).fontSize) <= 13, 'Session scores inherit compact shared footer styling');
		}
		replay.hidden = true;
		await settle();
		unchanged(longNames.board, layout('Replay hidden').board, 'Hiding replay preserves reserved board geometry');
		// Feedback geometry must not depend on a party-table ancestor. Use a
		// deliberately large intrinsic portrait to reproduce overflow on phones.
		const feedback = document.createElement('div'), picture = document.createElement('img'), words = document.createElement('span');
		feedback.className = 'game-table-feedback'; feedback.hidden = true;
		picture.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="1024" height="1536"%3E%3Crect width="1024" height="1536" fill="gold"/%3E%3C/svg%3E';
		picture.alt = ''; words.textContent = 'Public card proof with a long literal player name <Player & Friends>.';
		feedback.append(picture, words); document.querySelector('main').append(feedback);
		check(getComputedStyle(feedback).display === 'none', 'Hidden shared feedback stays hidden in every palette');
		feedback.hidden = false;
		await picture.decode();
		const thumbnail = picture.getBoundingClientRect(), feedbackBounds = feedback.getBoundingClientRect();
		check(thumbnail.width === 42 && thumbnail.height === 63 && thumbnail.right <= feedbackBounds.right, 'Large public artwork stays a bounded thumbnail without party-table styling');
		check(feedback.scrollWidth <= feedback.clientWidth + 1 && !feedback.querySelector('player'), 'Feedback text wraps literally within the surface');
		feedback.remove();
		const cash = new StarGamesMoneyEffect(() => null);
		check(cash.amountText(3) === '+$3' && cash.amountText(-7) === '−$7', 'Money feedback retains default dollar formatting');
		cash.clear(); cash.layer.remove();
		const money = new StarGamesMoneyEffect(seat => ({x:20 + seat * 120,y:120,width:60,height:24}), {amountPrefix:'',icon:'/ui/playful/table-dice.svg'});
		money.update({revision:0,money:[],active:false});
		const payment = {revision:1,elapsed:.3,duration:1,active:true,money:[{start:0,duration:1,seat:0,target:1,changes:[{seat:0,amount:-2},{seat:1,amount:2}]}]};
		money.update(payment, {paused:true,reduced:true});
		check(money.layer.querySelector('.is-gain').textContent === '+2' && money.layer.querySelector('.is-loss').textContent === '−2', 'Coin/token formatting retains exact signed amounts');
		const staticLeft = money.staticLeft;
		money.update({...payment,elapsed:0}, {paused:true,reduced:true});
		check(money.event.elapsed >= .3 && money.staticLeft === staticLeft, 'Duplicate paused snapshots preserve motion progress and static lifetime');
		check(!money.layer.querySelector('img') && money.layer.getAttribute('aria-hidden') === 'true' && getComputedStyle(money.layer).pointerEvents === 'none', 'Reduced money feedback has no flights and never captures input');
		money.update({...payment,revision:2}, {paused:true});
		if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
			const flight = money.layer.querySelector('img');
			check(flight?.src.endsWith('/ui/playful/table-dice.svg') && getComputedStyle(flight).objectFit === 'contain', 'Custom offline transfer artwork preserves its proportions');
		}
		money.clear(); check(!money.layer.childElementCount, 'Clearing money feedback removes every amount and flight'); money.layer.remove();
		const numbers = new StarGamesMoneyEffect(seat => ({x:20 + seat * 120,y:120,width:60,height:24}), {amountPrefix:'',amountBadge:false,showTransfers:false});
		numbers.update({revision:0,money:[],active:false});
		numbers.update({...payment,revision:3}, {paused:true});
		const gain = numbers.layer.querySelector('.is-gain'), loss = numbers.layer.querySelector('.is-loss');
		check(gain.getBoundingClientRect().bottom < 120 && loss.getBoundingClientRect().top > 144, 'Gains float above the balance and losses below it');
		check(getComputedStyle(gain).backgroundColor === 'rgba(0, 0, 0, 0)' && getComputedStyle(gain).borderTopWidth === '0px' && !numbers.layer.querySelector('img'), 'Plain signed amounts omit badges and transfer artwork');
		numbers.clear(); numbers.layer.remove();
		const order = StarGamesTurnStrip([{display_name:'Literal <player>',color:'#2463eb'},{display_name:'Out player',color:'#e53935',alive:false}],1,{tracked:true});
		document.body.append(order);
		check(order.children.length === 2 && order.lastElementChild.classList.contains('game-seat-eliminated') && order.lastElementChild.getAttribute('aria-label').endsWith(', eliminated') && !order.querySelector('.is-active'), 'Turn order preserves eliminated seats, mutes them, and rejects an eliminated current turn');
		check(getComputedStyle(order.lastElementChild).filter.includes('0.55') && !order.querySelector('player'), 'Eliminated turn names stay literal and inherit shared dimming'); order.remove();
		const docked=document.createElement('main');docked.className='game-controller game-board-controller game-docked-controller';docked.style.cssText='position:fixed;left:-2000px;top:0;width:320px;min-height:0';docked.innerHTML='<h2>Players</h2><div data-game-board-stage><section class="game-playfield"><div data-game-board-fit style="width:100%;aspect-ratio:1"></div><div class="game-board-controls"><p>Choose a building</p><button type="button" data-game-inline-action>Action</button></div></section></div>';document.body.append(docked);
		const dockedBoard=docked.querySelector('[data-game-board-fit]'),dockedControls=docked.querySelector('.game-board-controls'),dockedLayout=new StarGamesBoardLayout(dockedBoard,docked.querySelector('button'));await settle();
		check(Math.abs(dockedControls.getBoundingClientRect().bottom-(docked.getBoundingClientRect().bottom-parseFloat(getComputedStyle(docked).paddingBottom)))<2,'Shared board dock reaches the bottom edge without moving its input targets');
		const dockedAction=docked.querySelector('button');dockedControls.querySelector('p').textContent='A longer required decision still keeps every action reachable at the bottom.';await settle();check(docked.querySelector('button')===dockedAction&&dockedAction.getBoundingClientRect().height>=44&&dockedBoard.getBoundingClientRect().bottom<=dockedControls.getBoundingClientRect().top,'Measured dock growth preserves the live action and fitted board');dockedLayout.stopped=true;dockedLayout.observer.disconnect();cancelAnimationFrame(dockedLayout.frame);docked.remove();
		const collectionHost=document.createElement('main');collectionHost.className='game-controller';collectionHost.style.cssText='position:fixed;left:-2000px;top:0;width:300px';document.body.append(collectionHost);
		const owned=StarGamesCardTile(StarGamesCard({id:'sample',layout:'standard',rank:'A',suit:'spades',name:'Sample card'}),{label:'Sample card, 2 owned',onSelect:()=>{}}),empty=StarGamesCardTile(StarGamesCardPlaceholder(),{label:'Sample card, not owned',onSelect:()=>{}});empty.disabled=true;StarGamesButtonBadge(owned,2);StarGamesButtonBadge(empty,0);const darkGrid=StarGamesCardGrid([owned,empty]);darkGrid.classList.add('is-dark');collectionHost.append(darkGrid);await settle();
		check(getComputedStyle(owned).backgroundColor==='rgb(2, 27, 44)'&&getComputedStyle(empty).backgroundColor===getComputedStyle(owned).backgroundColor,'Dark shared card grids retain navy empty slots under the royal disabled-button palette');
		check(owned.querySelector('.game-notification-badge').textContent==='2'&&empty.querySelector('.game-notification-badge').hidden&&empty.disabled,'Card counts stay positive and unavailable slots stay disabled without zero badges');
		check(owned.getBoundingClientRect().width>=44&&owned.getBoundingClientRect().height>=44&&!darkGrid.querySelector('[title]'),'Dark card tiles preserve touch targets and omit hover popups');
		const symbol=StarGamesCard({id:'symbol',layout:'symbol',name:'Choose <one>',detail:'Pick any two tokens.',foot:'Public reference',accent:'#397c91'},{art:'/ui/playful/stat-resources.svg'});symbol.style.width='144px';collectionHost.append(symbol);await settle();
		check(symbol.querySelector('.game-symbol-title').textContent==='Choose <one>'&&!symbol.querySelector('one')&&symbol.querySelector('.game-symbol-detail').getBoundingClientRect().top>=symbol.querySelector('.game-symbol-art').getBoundingClientRect().bottom,'Shared symbol cards keep literal instructions beneath their contained artwork');
		check(!symbol.querySelector('.game-playing-card-value')&&symbol.getAttribute('aria-label').includes('Pick any two tokens')&&getComputedStyle(symbol).color==='rgb(255, 255, 255)','Symbol cards omit money fields and keep readable contrast and accessible rules');
		const hiddenSymbol=StarGamesCard({layout:'symbol',back:true,name:'Secret kind',detail:'Secret rule',accent:'#ff0000'},{art:'/ui/playful/stat-resources.svg'});check(!hiddenSymbol.textContent&&!hiddenSymbol.querySelector('svg')&&hiddenSymbol.getAttribute('aria-label')==='Card back'&&hiddenSymbol.style.getPropertyValue('--card-accent')==='#617c76','Symbol backs omit private text, artwork and identity colors');collectionHost.remove();
		{ // The centered opt-in uses only shared assets and synthetic public stats.
		qaLayout.stopped=true;qaLayout.observer.disconnect();
		document.querySelector('main').remove();
		const centered=document.createElement('main');centered.className='game-controller game-board-controller game-board-centered game-board-ui';
		centered.innerHTML='<header><h1 class="sr-only">Board example</h1><img class="game-title-art game-title-prominent" alt="" src="/ui/playful/stat-trophy.svg"><p id="connection" hidden>Connected</p><p id="status" class="sr-only">Your turn</p><div class="game-header-tools"><button class="game-help-button" aria-label="How to play">?</button></div></header><section class="game-playfield"><div id="board" role="group" aria-label="Centered board"></div><div class="game-board-controls game-board-tools"><button id="replay" data-game-inline-action hidden>Play again</button></div></section><div class="game-board-stats"></div>';
		document.body.append(centered);
		const centeredBoard=centered.querySelector('#board'),centeredStats=centered.querySelector('.game-board-stats');
		const stats=amount=>{centeredStats.innerHTML=Array.from({length:amount},(_,index)=>'<aside class="game-session-score game-current-game"><p>Player '+(index+1)+' longer name</p><p>4 / 10 HOME</p></aside>').join('');centeredStats.dataset.gameStatsColumns=amount>2?'3':'2';};
		stats(2);
		const centeredLayout=new StarGamesBoardLayout(centeredBoard,centered.querySelector('#replay'));
		const centeredFits=caption=>{
			const b=centeredBoard.getBoundingClientRect(),f=centeredStats.getBoundingClientRect();
			check(Math.abs(b.y+b.height/2-innerHeight/2)<2&&Math.abs(b.x+b.width/2-innerWidth/2)<2,caption+': board itself is centered');
			check(b.top>=0&&b.bottom<=innerHeight&&f.top>=0&&f.bottom<=innerHeight+1,caption+': board and complete stats fit');
			check(getComputedStyle(centeredStats).getPropertyValue('--game-board-stats-side').trim()==='1'?f.left>=b.right:f.top>=b.bottom,caption+': stats avoid the board');
			check(document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1,caption+': no page scroll');
		};
		await settle();centeredFits('Two-seat centered view');
		const centeredSize=centeredBoard.getBoundingClientRect().width;
		centered.classList.add('game-board-fill-space');centeredLayout.refresh();await settle();
		const filled=centeredBoard.getBoundingClientRect();
		check(filled.width>=centeredSize-1&&filled.top>=0&&filled.bottom<=innerHeight,'Available-space fitting enlarges or retains the board within the viewport');
		const settledFill=filled.top;await settle();check(Math.abs(centeredBoard.getBoundingClientRect().top-settledFill)<1,'Available-space fit remains stable after layout');
		centered.classList.remove('game-board-fill-space');centeredLayout.refresh();await settle();
		const help=centered.querySelector('.game-help-button').getBoundingClientRect(),logo=centered.querySelector('.game-title-art').getBoundingClientRect();
		check(help.width>=44&&help.height>=44&&help.top<=12&&help.right>=innerWidth-12,'Corner help has a full target');
		check(logo.height>=(innerWidth>innerHeight&&innerHeight<=560?64:100),'Centered title is prominent');
		stats(6);await settle();centeredFits('Six-seat centered view');
		centeredLayout.stopped=true;centeredLayout.observer.disconnect();
		centered.classList.add('game-camera-controller');
		const fitAnchor=document.createElement('div');fitAnchor.className='game-map-fit';fitAnchor.dataset.gameBoardFit='';centeredBoard.before(fitAnchor);
		centeredBoard.classList.add('game-board-canvas');centeredBoard.style.cssText='position:fixed;inset:0;width:100%;height:100%;max-width:none;aspect-ratio:auto;background:none';
		const canvasLayout=new StarGamesBoardLayout(centeredBoard,centered.querySelector('#replay'));await settle();
		const inner=document.createElementNS('http://www.w3.org/2000/svg','svg');centeredBoard.append(inner);
		const camera=new StarGamesBoardCamera(centeredBoard,{surface:inner,fitElement:fitAnchor,maxZoom:12});camera.apply();
		const chrome=centered.querySelector('.game-help-button').getBoundingClientRect(),statBounds=centeredStats.getBoundingClientRect();
		check(document.elementFromPoint(chrome.x+chrome.width/2,chrome.y+chrome.height/2)?.closest('button')===centered.querySelector('.game-help-button'),'Full-screen camera keeps corner help above its input canvas');
		check(!!document.elementFromPoint(statBounds.x+statBounds.width/2,statBounds.y+statBounds.height/2)?.closest('.game-board-stats'),'Full-screen camera keeps stats above its input canvas');
		const fitted=fitAnchor.getBoundingClientRect();check(Math.abs(fitted.y+fitted.height/2-innerHeight/2)<2,'Full-screen camera retains its centered fit anchor');
		const b=centeredBoard.getBoundingClientRect();
		centeredBoard.dispatchEvent(new WheelEvent('wheel',{clientX:b.x+b.width/2,clientY:b.y+b.height/2,deltaY:-300,cancelable:true}));
		check(camera.zoom>1,'Shared camera zooms an inner surface');camera.zoomAt(100,{x:b.width/2,y:b.height/2});check(camera.zoom===12,'Dense maps can opt into more magnification');camera.reset();
		const pointer=(type,x,y,target)=>target.dispatchEvent(new PointerEvent(type,{pointerId:11,button:0,buttons:type==='pointerup'?0:1,isPrimary:true,clientX:x,clientY:y,bubbles:true}));
		pointer('pointerdown',b.x+40,b.y+40,centeredBoard);pointer('pointermove',b.x+70,b.y+60,window);pointer('pointerup',b.x+70,b.y+60,window);
		const keyboardTarget=document.createElement('button');let keyboardClicks=0;keyboardTarget.addEventListener('click',()=>keyboardClicks++);centeredBoard.append(keyboardTarget);keyboardTarget.click();
		check(keyboardClicks===1,'Camera drag suppression preserves keyboard activation');
		camera.destroy();canvasLayout.stopped=true;canvasLayout.observer.disconnect();
		}
		window.qaResult = {run, checks, failures:0, seats:count, cards:presentation, boardWidth:opening.board.width, footerHeight:opening.footer.height, longFooterHeight:longNames.footer.height};
	} catch (error) {
		window.qaResult = {run, checks, failures:1, error:String(error)};
	}
})();`;

function fixture(url) {
	const seats = url.searchParams.get('seats') === '6' ? 6 : 2;
	const ledger = url.searchParams.get('cards') === 'ledger';
	const prominent = seats === 6;
	const cards = Array.from({length:seats}, (_, index) => ledger
		? `<aside class="game-score-card game-ledger game-text-score"><p data-player-name class="${index === 0 ? 'is-active-player' : ''}">Player ${index + 1}</p><output>0 WINS</output></aside>`
		: `<aside class="game-session-score"><p data-player-name class="${index === 0 ? 'is-active-player' : ''}">Player ${index + 1}</p><output>0 WINS</output><p>0 / 10 HOME</p></aside>`).join('');
	return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Shared board fixture</title><link rel="stylesheet" href="/styles.css"><style>
	#board { aspect-ratio:1; width:100%; margin:auto; background:repeating-conic-gradient(#f0d9a0 0% 25%, #6c452e 0% 50%) 0 0 / 25% 25%; }
	</style></head><body class="playful-game game-royal"><main class="game-controller game-board-controller"><header><img class="game-title-art${prominent ? ' game-title-prominent' : ''}" alt="Shared board example" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='${prominent ? 160 : 52}'%3E%3Crect width='480' height='${prominent ? 160 : 52}' rx='12' fill='%23efca6f'/%3E%3Ctext x='240' y='35' text-anchor='middle' font-size='28' fill='%2356351f'%3ESHARED BOARD%3C/text%3E%3C/svg%3E"><p id="connection" role="status">Connected as Player 1</p><p id="status" class="game-status game-status-reserved" role="status">Your turn.</p></header><section class="game-playfield"><div id="board" role="group" aria-label="Example square board"></div><div class="game-board-controls game-action-row game-action-compact"><button type="button">MOVE</button><button id="replay" class="game-primary" data-game-inline-action hidden>PLAY AGAIN</button></div></section><div class="game-board-stats ${ledger ? '' : 'game-paper game-paper-compact'}" data-game-stats-columns="${seats === 6 ? '3' : '2'}" role="group" aria-label="Players and session scores">${cards}</div></main><script src="/controller-sdk.js"></script><script src="/card-ui.js"></script><script src="/board-ui.js"></script><script>${assertions}</script></body></html>`;
}

const types = {'.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png'};
const missing = new Set();
const server = createServer(async (request, response) => {
	const url = new URL(request.url, 'http://127.0.0.1');
	try {
		if (url.pathname === '/') {
			response.writeHead(200, {'Content-Type':'text/html'});
			response.end(fixture(url));
			return;
		}
		const directory = url.pathname.startsWith('/ui/') ? join(root, 'ui') : join(root, 'web');
		const relative = url.pathname.startsWith('/ui/') ? url.pathname.slice(4) : url.pathname.slice(1);
		const file = resolve(directory, relative);
		if (!file.startsWith(directory + sep)) throw new Error('Unsafe asset path');
		const body = await readFile(file);
		response.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream'});
		response.end(body);
	} catch {
		if (url.pathname !== '/favicon.ico') missing.add(url.pathname);
		response.writeHead(404);
		response.end();
	}
});

await mkdir(output, {recursive:true});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const child = spawn(chrome, ['--headless', '--no-sandbox', '--disable-gpu', '--no-first-run', '--disable-background-networking', '--remote-debugging-port=0', `--user-data-dir=${join(output, 'profile-' + process.pid)}`], {windowsHide:true, stdio:['ignore', 'ignore', 'pipe']});
const ready = new Promise((resolve, reject) => {
	child.on('error', reject);
	child.stderr.on('data', chunk => {
		const match = String(chunk).match(/DevTools listening on (ws:\/\/[^\s]+)/);
		if (match) resolve(match[1]);
	});
});
let browser, page, timer, failures = 0, checks = 0, run = 0, observedGrowth = false;
try {
	const endpoint = await Promise.race([ready, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Chromium did not start')), 15000); })]);
	clearTimeout(timer);
	browser = await protocol(endpoint);
	const target = await browser.send('Target.createTarget', {url:'about:blank'});
	const tabs = await (await fetch(`http://127.0.0.1:${new URL(endpoint).port}/json/list`)).json();
	page = await protocol(tabs.find(tab => tab.id === target.targetId).webSocketDebuggerUrl);
	await page.send('Page.enable');
	for (const [name, width, height, reduced] of [['small',320,568,false], ['portrait',390,844,false], ['landscape',844,390,false], ['tablet',768,1024,false], ['desktop',1280,720,false], ['reduced',390,844,true]]) {
		await page.send('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor:1, mobile:false});
		await page.send('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion', value:reduced ? 'reduce' : 'no-preference'}]});
		for (const [cards, seats] of [['ledger',2], ['session',2], ['session',6]]) {
			run++;
			await page.send('Page.navigate', {url:`http://127.0.0.1:${server.address().port}/?cards=${cards}&seats=${seats}&run=${run}`});
			let result;
			for (let attempt = 0; attempt < 300; attempt++) {
				await delay(50);
				const reply = await page.send('Runtime.evaluate', {expression:'window.qaResult', returnByValue:true});
				result = reply.result.value;
				if (result?.run === run) break;
			}
			if (result?.run !== run) {
				const detail=await page.send('Runtime.evaluate',{expression:'JSON.stringify({result:window.qaResult,progress:window.qaProgress,ready:document.readyState})',returnByValue:true});
				throw new Error(name + ': assertions did not finish: '+detail.result.value);
			}
			checks += result.checks;
			failures += result.failures;
			observedGrowth ||= result.longFooterHeight > result.footerHeight + 1;
			console.log(`${name}/${cards}-${seats}: ${JSON.stringify(result)}`);
			const screenshot = await page.send('Page.captureScreenshot', {format:'png', captureBeyondViewport:false});
			await writeFile(join(output, `${name}-${cards}-${seats}.png`), Buffer.from(screenshot.data, 'base64'));
		}
	}
	checks += 2;
	if (!observedGrowth) { failures++; console.error('FAIL: no viewport exercised observed long-name footer growth'); }
	if (missing.size) { failures++; console.error('FAIL: missing shared offline assets: ' + [...missing].join(', ')); }
} finally {
	clearTimeout(timer);
	page?.socket.close();
	if (browser) { await browser.send('Browser.close').catch(() => {}); browser.socket.close(); }
	else child.kill();
	await new Promise(resolve => server.close(resolve));
}
console.log(`Shared board controllers: ${checks} checks, ${failures} failures`);
if (failures) process.exitCode = 1;
