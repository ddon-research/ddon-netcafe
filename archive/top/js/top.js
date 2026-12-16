$(function () {
	$('.column').matchHeight();
	$('#divSlideBox').mainTitle({});
});

(function ($) {
	$.fn.mainTitle = function (options) {
		var item = $(this),
				opts = $.extend({
					slidObj: $('#slideObj'),
					slidNaviObj: $('#slideNaviObj'),
					slideNext : $('#slideNext'),
					slidePre : $('#slidePre'),
					zIndex:100,
					displayTime: 5, 
				}, options),
				liList=null,
				//naviList=null,
				slideCnt= 1,
				timeID= 0,
				curIndex= 0,
				isAnimation = false, 
				pauseAnimation = false, 
				methods = {};

		methods = {	
			init: function () {
				
				//methods.createHtml();
				liList = opts.slidObj.find('li').css({display:'none'});
				//naviList = opts.slidNaviObj.find('li');

				opts.slidObj.find('li:first-child').css({display:'block'});
				slideCnt = liList.length;
				methods.setNavi();
				methods.waitInterval();

				opts.slideNext.bind("click", methods.goNext);
				opts.slidePre.bind("click", methods.goPre);

			}
			, setNavi: function(){
				//
				var fnMouseOver = (function(){
					try{clearTimeout(timeID);} catch(e) { }
					pauseAnimation = true;
				});
				var fnMouseOut = (function(){
					methods.waitInterval();
					pauseAnimation = false;
				});
				var fnClick = (function(){
					methods.animate(undefined, parseInt($(this).attr('liIndex')));
					//isAnimation = false;
					return false;
				}); 

				for(var i = 0; i < slideCnt; i++) {
					var liObj = $('<li '+ (i==0 ? 'class="select"' : '') +'><a href="#"></a></li>').appendTo(opts.slidNaviObj);
					liObj.attr('liIndex', i);
					liObj.on('mouseover', fnMouseOver);
					liObj.on('mouseout', fnMouseOut);
					liObj.on('click', fnClick);
				}

				//slideCnt
			}
			, waitInterval: function() {
				if(slideCnt <= 1) return;

				try{clearTimeout(timeID);} catch(e) { }
				timeID = setTimeout(methods.animate, opts.displayTime * 1000);
			}
			, animate: function(go, next) {
				if(isAnimation || slideCnt <= 1)
					return;

				isAnimation = true;

				var nextIndex = (curIndex+1) >= slideCnt ? 0 : (curIndex+1);
				if(next !== undefined && curIndex !== next)
					nextIndex = next;
				if(go === -1)
					nextIndex = (curIndex-1) <= -1 ? (slideCnt-1) : (curIndex-1);

				liList.css({zIndex:opts.zIndex-2});
				liList.filter(':eq('+ curIndex + ')').css({zIndex:opts.zIndex-1});
				liList.filter(':eq('+ nextIndex + ')').css({display:'none',zIndex:opts.zIndex}).fadeIn('slow', function(){ isAnimation = false; });

				opts.slidNaviObj.find('li:eq('+ curIndex + ')').removeClass('select');
				opts.slidNaviObj.find('li:eq('+ nextIndex + ')').addClass('select');

				curIndex = nextIndex;

				//$('.debug').text('curIndex:' + curIndex + ', nextIndex:' + nextIndex);

				if(pauseAnimation) return;
				methods.waitInterval();
			}
			, goPre: function(){
				try{clearTimeout(timeID);} catch(e) { }
				methods.animate(-1);
				return false;
			}
			, goNext: function(){
				try{clearTimeout(timeID);} catch(e) { }
				methods.animate(1);
				return false;
			}
		}

		methods.init();
		item.methods = methods;
		item.opts = opts;
		return item;
	};
} (jQuery));